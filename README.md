# ResolveAI — Agentic Enterprise Intelligence & Customer Support Platform

ResolveAI is an enterprise customer-support intelligence platform built with React, TypeScript, Tailwind CSS, FastAPI, Supabase PostgreSQL (`pgvector`), Scikit-learn, Hugging Face Transformers, Sentence Transformers, LangGraph, and Groq LLM inference.

---

## 1. Project Overview
ResolveAI helps customer-support teams:
- Manage, search, filter, and triage support tickets.
- Automatically classify ticket categories using a trained TF-IDF + Logistic Regression model.
- Analyze customer sentiment with DistilBERT (`distilbert-base-uncased-finetuned-sst-2-english`) and transparent fallback handling.
- Determine explainable priority recommendations using a deterministic rules-based engine.
- Ingest company policy documents (PDF, TXT, MD) into `pgvector` and answer questions with grounded RAG citations.
- Execute an auditable agent workflow that drafts responses and pauses for human-in-the-loop (HITL) approval before applying allowlisted internal updates.
- Monitor real database-derived metrics and ML evaluation benchmarks.

## 2. Features
- **Overview Dashboard**: Live KPI cards, Ticket Volume Trend chart, Customer Sentiment Donut chart, AI Operations status panel, and Priority Queue table.
- **Ticket Inbox & Detail**: Search, status/priority/category filters, pagination, ticket creation modal, on-demand AI triage, and agent execution.
- **AI Insights**: Real held-out model evaluation metrics (Accuracy, Macro-F1, Precision, Recall) and model transparency documentation.
- **Knowledge Base**: Validated document upload (`.pdf`, `.txt`, `.md`, max 10 MB), chunking, 384-dim `all-MiniLM-L6-v2` embeddings, and grounded RAG Q&A with source citations.
- **Agent Runs & Approvals**: Step-by-step workflow trace, retrieved sources, drafted response, and Human-in-the-Loop Approve / Reject controls with audit logging.
- **Analytics**: Category distribution, sentiment breakdown, daily volume trends, and classifier benchmarks.
- **Settings**: Demo operator profile preferences, live system health checks, and security governance summary.

## 3. Architecture
```mermaid
flowchart LR
  U[Support User] --> FE[React + Vite + TypeScript]
  FE --> API[FastAPI REST API /api/v1]
  API --> DB[(Supabase PostgreSQL + pgvector)]
  API --> ML[Scikit-learn TF-IDF + LogReg]
  API --> NLP[DistilBERT SST-2 Sentiment]
  API --> RAG[MiniLM-L6-v2 + Groq Grounded Q&A]
  API --> AG[Agent Workflow + HITL Approval]
  AG --> DB
```

## 4. Tech Stack
- **Frontend**: React, Vite, TypeScript, Tailwind CSS v4, Recharts, Lucide React, React Router, Axios
- **Backend**: Python 3.11, FastAPI, Pydantic, Uvicorn
- **Database & Vector Store**: Supabase PostgreSQL + `pgvector`
- **ML & NLP**: Scikit-learn (`TfidfVectorizer` + `LogisticRegression`, `MultinomialNB` baseline), Hugging Face `transformers`, `sentence-transformers/all-MiniLM-L6-v2`
- **LLM & Agent**: Groq API (`openai/gpt-oss-120b`), LangGraph / structured workflow orchestration

## 5. Folder Structure
```
Resolve AI/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI routes & API contract
│   │   ├── ml/                  # Dataset adapter, training, predictor, sentiment, priority
│   │   └── rag/                 # Chunker & 384-dim embedding generator
│   ├── tests/                   # Pytest unit & integration tests
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/Layout.tsx
│   │   ├── lib/api.ts
│   │   └── pages/               # Overview, Inbox, TicketDetail, AiInsights, KnowledgeBase, AgentRuns, Analytics, Settings
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── data/
│   ├── raw/                     # Original Kaggle dataset (preserved untouched)
│   ├── processed/               # Cleaned tickets_clean.csv
│   └── demo_policies/           # Clearly labelled fictional demo policy docs
├── models/                      # Saved joblib model & evaluation_report.json
├── scripts/
│   ├── migrations/01_initial_schema.sql
│   └── seed_database.py
└── docs/                        # Architecture, specs, audit, model card, status
```

## 6. Prerequisites
- Python 3.11+
- Node.js 20+ & npm
- A Supabase project with `pgvector` enabled
- A Groq API key

## 7. Environment Configuration
Copy `backend/.env.example` to `backend/.env` and fill in your server-side credentials:
- `SUPABASE_URL`, `SUPABASE_KEY`
- `GROQ_API_KEY`, `GROQ_MODEL`
- `HF_TOKEN` (optional)

Copy or create `frontend/.env`:
- `VITE_API_BASE_URL=http://localhost:8000`

Never expose `GROQ_API_KEY`, `SUPABASE_KEY` (service/secret key), or database passwords in `VITE_*` variables.

## 8. Supabase Setup
1. Open your Supabase project → **SQL Editor** → **New query**.
2. Paste the entire contents of `scripts/migrations/01_initial_schema.sql` and run it.
3. Verify all tables (`profiles`, `tickets`, `knowledge_documents`, `document_chunks`, `agent_runs`, `approvals`, `audit_logs`) and `match_document_chunks` RPC function are created.
4. Seed demo tickets from the Kaggle dataset:
   ```bash
   python scripts/seed_database.py
   ```

## 9. Backend Startup
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs are available at `http://localhost:8000/docs`.

## 10. Frontend Startup
```bash
cd frontend
npm install
npm run dev
```
The dashboard runs at `http://localhost:5173`.

## 11. ML Training
To preprocess the Kaggle dataset and train/evaluate the category classifier:
```bash
python backend/app/ml/dataset_adapter.py
python backend/app/ml/train.py
```
Artifacts are saved to `models/ticket_classifier.joblib`, `models/evaluation_report.json`, and `docs/MODEL_CARD.md`.

## 12. Running Tests
Backend tests:
```bash
pytest backend/tests/test_api.py -v
```
Frontend typecheck and production build:
```bash
cd frontend
npm run build
```

## 13. Deployment
- **Frontend (Vercel)**: Import `frontend/`, set `VITE_API_BASE_URL` to your Render backend URL, build command `npm run build`, output `dist`. `frontend/vercel.json` handles SPA routing.
- **Backend (Render)**: Deploy using `render.yaml` (`rootDir: backend`, `uvicorn app.main:app --host 0.0.0.0 --port $PORT`). Configure environment variables in Render dashboard and set `FRONTEND_ORIGIN` to your Vercel URL.

## 14. Known Limitations
- **Synthetic Training Data**: The Kaggle customer support dataset uses templated descriptions, which limits real-world category classification accuracy (~36.8% on held-out test set).
- **Rules-Based Priority**: Priority recommendations use a deterministic keyword & sentiment rules engine rather than a trained ML classifier.
- **Sentiment Scope**: DistilBERT SST-2 classifies English positive/negative tone only, not granular customer emotions.
- **Demo Mode Auth**: Authentication uses a single-operator demo profile for MVP evaluation; multi-tenant Supabase Auth JWT enforcement should be enabled before production rollout.
- **Mock External Tools**: Agent actions never issue real refunds or send real external emails.
