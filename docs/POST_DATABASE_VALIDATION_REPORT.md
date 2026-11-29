# ResolveAI — Post-Database Setup, Integration & End-to-End Validation Report

**Validation Date:** November 2026  
**Workspace:** `D:\Resolve AI`

---

## 1. Supabase Connection Result
- **Target Project:** `pqsxetqusmwrirantiho.supabase.co`
- **Backend `.env` Keys Verified:** `APP_ENV`, `APP_SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `GROQ_API_KEY`, `GROQ_MODEL`, `HF_TOKEN`, `EMBEDDING_MODEL`, `FRONTEND_ORIGIN`, `PORT`, `MAX_UPLOAD_MB`.
- **Frontend `.env` Keys Verified:** `VITE_API_BASE_URL`, `VITE_APP_NAME` (zero secret keys exposed to browser).
- **Connectivity Status:** `HTTP 200` on PostgREST `/rest/v1/` and all 7 tables.

## 2. Schema Validation Result
Verified live against `scripts/migrations/01_initial_schema.sql`:
- Tables present in `public`: `profiles` (5 cols), `tickets` (22 cols), `knowledge_documents` (9 cols), `document_chunks` (7 cols, `vector(384)`), `agent_runs` (11 cols), `approvals` (7 cols), `audit_logs` (7 cols).
- Vector RPC function present: `/rpc/match_document_chunks`.
- **Note on `ivfflat` index:** `document_chunks_embedding_idx` uses `ivfflat (lists = 100)`. On tables with fewer than 100 rows, `ivfflat` can return 0 rows with default `probes=1`. Added an exact cosine similarity fallback in `backend/app/main.py` (`POST /api/v1/knowledge/query`) when RPC returns empty on small tables.

## 3. RLS & Security Review
- All database access is routed exclusively through FastAPI (`backend/app/main.py`) using server-side credentials.
- Frontend (`frontend/.env`) contains no Supabase keys, Groq keys, or HF tokens.
- **Recommendation:** Enable Row Level Security (RLS) on all 7 tables in Supabase without adding public `anon` write policies so direct browser access remains blocked while the server-side backend continues operating normally.

## 4. Seed Script Review (`scripts/seed_database.py`)
- Reads `data/processed/tickets_clean.csv` (cleaned Kaggle dataset).
- Maps CSV columns accurately to `tickets` schema.
- Masks customer emails (`j***@example.com`).
- Updated to check existing `ticket_number` and `profiles.email` before inserting, making repeated runs idempotent without duplicates or errors.

## 5. Records Inserted & 6. Database Row Counts
- **Seeded:** 1 demo admin profile (`admin@resolveai.demo`) + 100 masked demo tickets (`TKT-1000` to `TKT-1099`).
- **Live Table Counts after E2E validation & cleanup of temporary `[TEST]` ticket:**
  - `profiles`: `1`
  - `tickets`: `100`
  - `knowledge_documents`: `1` (`return_and_refund_policy.md`, indexed)
  - `document_chunks`: `2`
  - `agent_runs`: `0` (temporary test runs cleaned up with `[TEST]` ticket)
  - `approvals`: `0`
  - `audit_logs`: `4`

## 7. Ticket CRUD Test Results
- `GET /api/v1/tickets?page=1&page_size=5` → `200`, `total=100`, `returned=5`
- Filters verified: `status=open` (19), `priority=critical` (28), `category=billing_payment` (47), `search=TKT-100` (10)
- `POST /api/v1/tickets` → created `[TEST]` ticket, `GET` verified, `PATCH` status to `in_progress` verified, `POST /analyze` verified, and temporary `[TEST]` record deleted cleanly.

## 8. ML Evaluation Results
- **Dataset Class Distribution (`tickets_clean.csv`, 8,469 rows):**
  - `billing_payment`: 3,386 (Majority-class baseline: `39.98%`)
  - `technical_issue`: 1,747
  - `subscription`: 1,695
  - `product_question`: 1,641
- **Evaluated Models (Stratified 80/20 split — 6,775 train / 1,694 test):**
  - `LogisticRegression` (default): Accuracy `36.84%`, Macro-F1 `17.86%`
  - `MultinomialNB`: Accuracy `39.96%`, Macro-F1 `14.72%`
  - `LogisticRegression` (`class_weight='balanced'`, `C=0.5`): Accuracy `23.67%`, Macro-F1 `22.84%`
- **Root Cause:** The Kaggle dataset (`suraj520/customer-support-ticket-dataset`) assigns `Ticket Type` independently of the templated text descriptions, yielding near-random separability across classes. This limitation is documented in `docs/MODEL_CARD.md` and displayed transparently on the `AI Insights` page.
- **Path Fix Applied:** Updated `backend/app/ml/predictor.py` and `backend/app/main.py` to resolve `models/ticket_classifier.joblib` via absolute repo path so `/health` reports `"ml_model": "loaded"` regardless of working directory.

## 9. Sentiment Model Status
- Configured for `distilbert/distilbert-base-uncased-finetuned-sst-2-english` with graceful lexicon heuristic fallback when Hugging Face weights are not locally cached.
- Verified positive, negative, and empty-text handling in `pytest`.

## 10. RAG Ingestion & Retrieval Results
- Uploaded `data/demo_policies/return_and_refund_policy.md` → `status="indexed"`, `chunk_count=2`, 384-dim embeddings stored in `document_chunks`.
- **Related Query** (*"What is the refund eligibility window for defective hardware items?"*): Retrieved 2 chunks (similarity `0.6722`, `0.4849`), Groq generated grounded answer citing `return_and_refund_policy` (*"within 7 calendar days of physical delivery"*).
- **Unrelated Query** (*"What is the secret WiFi password for the Mars orbital station?"*): Retrieved 0 chunks, returned *"The knowledge base does not contain sufficient information to answer this question."*

## 11. Agent Workflow & Approval Results
- Executed `POST /api/v1/agent/runs` → created `pending_approval` run + `approvals` record + `audit_logs`.
- **Rejection Test:** `POST /approve` with `decision="rejected"` set run status to `rejected`, left ticket status unchanged (`in_progress`), and blocked subsequent re-approval with `HTTP 400`.
- **Approval Test:** `POST /approve` with `decision="approved"` set run status to `completed` and applied allowlisted internal updates.

## 12. Frontend Integration & 14. Build Results
- All 8 routes (`/overview`, `/inbox`, `/inbox/:ticketId`, `/ai-insights`, `/knowledge-base`, `/agent-runs`, `/analytics`, `/settings`) connected to live `http://localhost:8000` `/api/v1/*` and `/health` endpoints and verified in headless Chrome (`0` API failures, `0` console errors).
- See [FRONTEND_INTEGRATION_DEBUG_REPORT.md](file:///D:/Resolve%20AI/docs/FRONTEND_INTEGRATION_DEBUG_REPORT.md) for root-cause analysis of silent error swallowing, CORS (`127.0.0.1` + `localhost`), AI Insights availability vs evaluation separation, Priority Queue sorting, URL search sync, and 90s cold-start timeout fixes.
- `cd frontend && npm run build` (`tsc && vite build`): **Passed** (2,845 modules transformed, 0 errors).

## 13. Backend Test Results
- `pytest backend/tests/test_api.py -v`: **8 passed**.

## 15. Outstanding Issues & 16. Optional Next Steps
1. **Enable RLS in Supabase Dashboard** on all 7 `public` tables (with no public `anon` policies) as defense-in-depth.
2. **Start local servers** to browse the live UI:
   - Backend: `cd "d:\Resolve AI\backend" && uvicorn app.main:app --reload --port 8000`
   - Frontend: `cd "d:\Resolve AI\frontend" && npm run dev`
