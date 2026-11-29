# ResolveAI — Frontend & Backend Integration Debug Report

**Date:** November 2026  
**Workspace:** `D:\Resolve AI`  
**Scope:** End-to-end diagnosis, fixes, and browser verification connecting the React/Vite frontend (`http://localhost:5173`) to the FastAPI backend (`http://localhost:8000`) and Supabase database.

---

## 1. Root Causes Identified

### A. Silent Error Swallowing Across Frontend Pages (Primary UI Symptom Cause)
- **Observed Symptoms:** Overview showed `0` KPIs, Priority Queue showed no tickets, Inbox showed `0 total tickets`, AI Insights showed `Classifier Status: Not Trained`, Groq RAG Engine showed `Not configured`, Knowledge Base showed `0` documents, Agent Runs showed `0` runs, Analytics showed empty charts, and Settings displayed `"Backend API is unreachable."`
- **Root Cause:** In `Overview.tsx`, `Inbox.tsx`, `AiInsights.tsx`, `KnowledgeBase.tsx`, `AgentRuns.tsx`, and `Analytics.tsx`, every API call caught errors silently (`catch(() => null)` or `catch(() => [])`). Whenever backend requests failed (e.g., backend server not running on port `8000`, CORS mismatch, or request timeout), React rendered fallback zeros and `"Not Trained"` / `"Not configured"` strings instead of surfacing the connectivity or HTTP error. Only `Settings.tsx` propagated its `catch` into an error state.

### B. CORS Origin Restriction & Vite Dev Proxy Binding
- **Root Cause:**
  1. `backend/app/main.py` only allowed `http://localhost:5173` and `http://localhost:3000`. Requests originating from `http://127.0.0.1:5173` received no `Access-Control-Allow-Origin` header (`None`).
  2. `frontend/vite.config.ts` proxied `/api` and `/health` to `http://localhost:8000`, which on Windows Node.js can attempt IPv6 `::1` while `uvicorn` binds IPv4 `127.0.0.1`.
- **Fix:**
  - Updated `backend/app/main.py` CORS middleware to allow `FRONTEND_ORIGIN` plus explicit local dev origins (`localhost` and `127.0.0.1` on ports `5173`, `4173`, `3000`) only when `APP_ENV != "production"`, keeping production restricted to configured `FRONTEND_ORIGIN` (no wildcard `*`).
  - Kept `frontend/src/lib/api.ts` targeting `VITE_API_BASE_URL` (`http://localhost:8000`) and added `extractApiError()` to surface HTTP status codes and connectivity errors cleanly.
  - Updated `frontend/vite.config.ts` proxy target to `http://127.0.0.1:8000`.

### C. AI Insights Conflated Model Availability with Evaluation & Ignored `/health`
- **Root Cause:** `frontend/src/pages/AiInsights.tsx` did not call `GET /health` at all, and displayed `"Active"` vs `"Not Trained"` solely from `modelMetrics?.model_name`. If the API failed, it displayed `"Not Trained"`. Furthermore, it did not separate model file availability (`ml_model: "loaded"`) from held-out predictive quality (`36.8%` accuracy on synthetic Kaggle data).
- **Fix:** Updated `AiInsights.tsx` to call `getHealth()`, `getAnalyticsOverview()`, and `getModelMetrics()`, clearly separating **Model Availability** (`Loaded` / `Not Loaded`), **Held-Out Accuracy** (`36.8%`, explicitly noted as low separability on synthetic Kaggle data), and **Groq RAG Engine** (`Configured` / `Not configured`).

### D. Overview Priority Queue & Assignee Column Mismatch
- **Root Cause:** `Overview.tsx` fetched `getTickets({ page_size: 10 })` ordered only by `created_at desc` (mixing `low`/`medium` tickets into Priority Queue) and rendered `t.customer_name` under the `Assignee` table header.
- **Fix:** Added `priorities` and `sort_by=priority` filtering/sorting to `GET /api/v1/tickets` in `backend/app/main.py`, updated `Overview.tsx` to query `{ priorities: "critical,high", sort_by: "priority", page_size: 10 }`, and updated the Assignee cell to display `t.assignee_id` or `"Unassigned"`.

### E. Global Search URL Sync & Analytics Date Range Wiring
- **Root Cause:** `Layout.tsx` navigated to `/inbox?search=...`, but `Inbox.tsx` ignored URL query parameters. Additionally, `Layout.tsx` passed `{ dateRange }` via `<Outlet context>` (defaulting to `"7d"`), which neither `Overview.tsx` nor `Analytics.tsx` consumed.
- **Fix:** Wired `useSearchParams()` in `Inbox.tsx` to read and apply `?search=`, added optional `days` query filtering to backend `/api/v1/analytics/*` endpoints, connected `Overview.tsx` and `Analytics.tsx` to `{ dateRange }`, and defaulted `dateRange` to `"all"` so initial dashboard counts reflect all `100` database tickets.

### F. Agent Run RAG Chunk Retrieval & Cold-Start Request Timeouts
- **Root Cause:**
  1. `POST /api/v1/agent/runs` called `match_document_chunks` RPC directly without the exact cosine fallback used in `/api/v1/knowledge/query`, causing 0 retrieved chunks when `document_chunks` has `< 100` rows under the `ivfflat` index.
  2. Cold-start SentenceTransformer loading (`all-MiniLM-L6-v2`) + Groq inference exceeded Axios's default `30000ms` timeout on the first request after server startup.
- **Fix:** Extracted shared `_retrieve_similar_chunks()` helper in `backend/app/main.py` for both `/api/v1/knowledge/query` and `/api/v1/agent/runs`, and increased Axios request timeout to `90000ms` for `analyzeTicket`, `queryKnowledge`, and `createAgentRun`.

---

## 2. Files Changed

| File | Summary of Changes |
|---|---|
| `backend/app/main.py` | Explicit dev/prod CORS origins (`localhost` + `127.0.0.1` in dev); `priorities` and `sort_by=priority` on `/api/v1/tickets`; shared `_retrieve_similar_chunks()` helper with exact cosine fallback; optional `days` filter on analytics endpoints |
| `frontend/src/lib/api.ts` | Target `VITE_API_BASE_URL` (`http://localhost:8000`); added `extractApiError()`; added `days` parameter to analytics calls; `90000ms` timeout on ML/RAG/Agent endpoints |
| `frontend/vite.config.ts` | Updated proxy target to `http://127.0.0.1:8000` |
| `frontend/src/components/Layout.tsx` | Changed default `dateRange` to `"all"` |
| `frontend/src/pages/Overview.tsx` | Removed silent `.catch` fallbacks; wired `dateRange` & Retry banner; Priority Queue fetches `critical,high` sorted by priority; fixed Assignee column |
| `frontend/src/pages/Inbox.tsx` | Synced `?search=` URL parameter via `useSearchParams()`; added visible API error banner with Retry |
| `frontend/src/pages/TicketDetail.tsx` | Surfaced explicit HTTP/connectivity errors via `extractApiError()` |
| `frontend/src/pages/AiInsights.tsx` | Integrated `/health`; separated Model Availability (`Loaded`) from Held-Out Accuracy (`36.8%`); displayed Groq status (`Configured`); added error banner |
| `frontend/src/pages/KnowledgeBase.tsx` | Added visible document-load error banner with Retry |
| `frontend/src/pages/AgentRuns.tsx` | Added visible run-load/detail error banner with Retry |
| `frontend/src/pages/Analytics.tsx` | Wired `dateRange` context and visible error banner with Retry |
| `frontend/src/pages/Settings.tsx` | Used `extractApiError()` for clearer health diagnostic messages |

---

## 3. Before-and-After Behavior & API Responses

| Endpoint / View | Before (Observed Issue) | After (Verified Live) |
|---|---|---|
| `GET /health` | Settings displayed `"Backend API is unreachable."` when unreachable; `127.0.0.1:5173` lacked CORS header | `HTTP 200`: `{"status":"healthy","supabase":"connected","groq":"configured","ml_model":"loaded"}`; CORS returns matching `Access-Control-Allow-Origin` for `localhost:5173` and `127.0.0.1:5173` |
| `GET /api/v1/analytics/overview` | Overview showed `0` Total / `0` Open / `0` Critical | `HTTP 200`: `{"total_tickets":100,"open_tickets":62,"critical_tickets":28,"resolved_tickets":38,"pending_approvals":0}` rendered on Overview & Analytics |
| `GET /api/v1/tickets` | Inbox showed `0 total tickets`; Overview Priority Queue empty or unsorted | `HTTP 200`: `total: 100`, all 7 pages accessible in Inbox; Priority Queue displays real `critical`/`high` tickets; `?search=TKT-100` filters to `10 total tickets` |
| `GET /api/v1/analytics/model-metrics` + `/health` | AI Insights showed `Classifier Status: Not Trained` & Overview showed `Not configured` | AI Insights displays `Model Availability: Loaded`, `Held-Out Accuracy: 36.8%` (with synthetic data warning), and `Groq RAG Engine: Configured`; Overview displays `Ready` and `36.8%` |
| `GET /api/v1/knowledge/documents` & `POST /api/v1/knowledge/query` | Knowledge Base showed `0` indexed documents | Displays `1 files`, `return_and_refund_policy` (`2 chunks`, `Indexed`); relevant query returns grounded answer (*"within 7 calendar days of physical delivery"*, `62% match`, 2 sources); unrelated query returns *"The knowledge base does not contain sufficient information to answer this question."* |
| `POST /api/v1/agent/runs` & `POST /approve` | Agent Runs showed `0` runs without error context; `create_agent_run` missed small-table chunks | Created run on `[TEST]` ticket retrieved `return_and_refund_policy`, paused at `pending_approval`, and UI `"Approve & Apply"` succeeded (`"Action approved and allowlisted ticket updates applied."`), followed by clean deletion of temporary test records |

---

## 4. Actual Verification Results

### Live Browser Verification (Headless Chrome via CDP against `uvicorn :8000` + `vite :5173`)
- **Routes verified (`HTTP 200`, `0` API failures, `0` console errors):**
  - `/overview`: Rendered `100` total tickets, `62` open tickets, `28` critical tickets, `Ready` Groq status, `36.8%` classifier accuracy, and `Priority Queue` (`TKT-*`).
  - `/inbox`: Rendered `100 total tickets`, `Page 1 of 7`, paginated to `Page 7 of 7`, and `?search=TKT-100` filtered to `10 total tickets`.
  - `/ai-insights`: Rendered `Model Availability: Loaded`, `Held-Out Accuracy: 36.8%`, `Groq RAG Engine: Configured`, and full `Model Evaluation Report`.
  - `/knowledge-base`: Rendered `1 files`, `return_and_refund_policy`, `2 chunks`, `Indexed`.
  - `/agent-runs`: Rendered `Execution History` and full workflow + policy citations + approval gate during `[TEST]` run verification.
  - `/analytics`: Rendered `100`, `62`, `38`, `28`, category/sentiment/trend charts, and `Classifier Benchmark`.
  - `/settings`: Rendered `Supabase PostgreSQL: Connected`, `Groq LLM Inference: Configured`, `ML Category Model: Loaded`.
- **Interactive Workflows Verified in Browser:**
  - Relevant RAG query (*"What is the refund eligibility window for defective items?"*) returned cited answer referencing `return_and_refund_policy` (`62% match`).
  - Unrelated RAG query (*"What is the secret WiFi password for the Mars orbital station?"*) returned `"The knowledge base does not contain sufficient information to answer this question."`
  - Agent Run created from `/inbox/:ticketId` (`Run Agent`), inspected in `/agent-runs` with retrieved policy source `return_and_refund_policy`, and approved via `Approve & Apply`; temporary `[TEST]` ticket, run, approval, and audit logs cleaned up afterward.
- **Database Row Counts Verified After Cleanup:**
  - `profiles`: `1`, `tickets`: `100`, `knowledge_documents`: `1`, `document_chunks`: `2`, `agent_runs`: `0`, `approvals`: `0`, `audit_logs`: `4`.

### Backend Automated Tests & Frontend Build
- `python -m pytest "D:\Resolve AI\backend\tests\test_api.py" -v`: **8 passed** (`19.66s`).
- `cd "D:\Resolve AI\frontend" ; npm run build` (`tsc && vite build`): **Passed** (`2,845` modules transformed, `0` TypeScript errors, `1.18s`).

---

## 5. Remaining Limitations

1. **Both Servers Must Be Running:** On local development, both FastAPI (`uvicorn app.main:app --reload --port 8000`) and Vite (`npm run dev`) must be started; otherwise, the frontend now explicitly surfaces `"Cannot reach backend API at http://localhost:8000..."` rather than hiding failures as `0`.
2. **Vite Dev Host Binding (`127.0.0.1:5173`):** FastAPI CORS was verified (`TestClient`) for both `http://localhost:5173` and `http://127.0.0.1:5173`. However, `vite` without `--host` binds to `localhost` only, so visiting `http://127.0.0.1:5173` in a browser requires running `npm run dev -- --host` if `127.0.0.1` loopback is used instead of `localhost`.
3. **Demo Mode Authentication & RLS:** ResolveAI runs in single-operator Demo Mode with all database operations routed server-side through FastAPI (`backend/.env`). End-user JWT login and per-user Supabase RLS policies are not wired to browser login flows yet.
4. **Category Classifier Accuracy (`36.84%`):** As documented in `docs/MODEL_CARD.md`, the TF-IDF + Logistic Regression model reflects weak class-to-text separability in the synthetic Kaggle dataset (`40.0%` majority-class baseline). It should only be used as an assisted triage signal alongside human review.
5. **Average First Response KPI (`—`):** The `tickets` schema has `created_at`, `updated_at`, and `resolved_at`, but no `first_response_at` column; therefore `Avg First Response` honestly displays `—` (`"Awaiting response timestamps"`).
