# ResolveAI — Project Audit and Technical Discovery Report

**Audit Date:** November 2026  
**Auditor:** Senior Full-Stack & AI Systems Architect  
**Workspace:** `D:\Resolve AI`  
**Target Application:** ResolveAI — Agentic Enterprise Intelligence & Customer Support Platform  

---

## 1. Existing Workspace Folder Structure

```
D:\Resolve AI
├── data/
│   └── raw/
│       └── customer_support_tickets.csv    (3.94 MB, 8,469 rows)
├── design/
│   └── README.md                           (Visual reference notes)
├── docs/
│   ├── 01_PRODUCT_REQUIREMENTS.md
│   ├── 02_SYSTEM_ARCHITECTURE.md
│   ├── 03_DATA_AND_ML.md
│   ├── 04_DATABASE_SCHEMA.md
│   ├── 05_API_CONTRACT.md
│   ├── 06_RAG_AND_AGENT_SPEC.md
│   ├── 07_UI_UX_SPEC.md
│   ├── 08_SECURITY_AND_PRIVACY.md
│   ├── 09_DEPLOYMENT.md
│   ├── 10_TEST_PLAN.md
│   ├── 11_ENVIRONMENT_VARIABLES.md
│   ├── 12_BUILD_SEQUENCE.md
│   └── IMPLEMENTATION_STATUS.md
├── prompts/
│   ├── 00_MASTER_INSTRUCTIONS.md
│   ├── 01_SCAFFOLD.md
│   ├── 02_DATABASE_TICKETS.md
│   ├── 03_ML_PIPELINE.md
│   ├── 04_RAG.md
│   ├── 05_AGENT.md
│   ├── 06_FRONTEND.md
│   ├── 07_TEST_DEPLOY.md
│   └── 08_UI_IMAGE_PROMPT.md
├── README.md
└── UI Dashboard Look.png                    (Visual UI benchmark)
```

---

## 2. Files Inspected

- **Documentation**: All 13 markdown files in `docs/` thoroughly analyzed.
- **Prompts**: All 9 execution prompts in `prompts/` inspected and mapped to deliverables.
- **Design Assets**: `UI Dashboard Look.png` and uploaded reference image `media_1795907355232_b6e64393.jpg` analyzed for color palette, layout proportions, card styles, typography, tables, and sparkline widgets.
- **Data**: `data/raw/customer_support_tickets.csv` verified directly with pandas.

---

## 3. Documentation & Specification Interpretation

1. **Product Purpose**: Compact, high-credibility B2B customer support intelligence application that ingests support tickets, predicts category and priority, analyzes sentiment, retrieves grounded knowledge base policies, drafts responses, and executes safe agentic workflows governed by Human-in-the-Loop (HITL) approvals.
2. **Design System**: Light theme, crisp white/cool-grey canvas (`#F8FAFC`, `#FFFFFF`), navy/slate typography (`#0F172A`, `#334155`), restrained cobalt/royal blue primary accents (`#2563EB`), thin borders (`#E2E8F0`), subtle drop shadows, dense information tables, real charts (Recharts), and absolute zero AI gimmicks (no neon, no purple glow, no glassmorphism).
3. **Architecture**: Modular monolith with FastAPI backend (`/api/v1`) and React + Vite + TypeScript frontend.
4. **Backend Services & Persistence**:
   - Supabase PostgreSQL with `pgvector` extension for chunks/embeddings.
   - Groq API for grounded RAG generation and agent reasoning.
   - Scikit-learn TF-IDF + Logistic Regression for ticket classification.
   - Hugging Face / Transformers (`distilbert-base-uncased-finetuned-sst-2-english`) for sentiment analysis.
   - Sentence-Transformers (`sentence-transformers/all-MiniLM-L6-v2`, 384 dimensions) for local semantic embeddings.
   - LangGraph for stateful agent orchestration with strict human approval gates.

---

## 4. Dataset Inspection Results (`data/raw/customer_support_tickets.csv`)

- **Total Rows**: 8,469
- **Total Columns**: 17
- **Exact Headers & Types**:
  1. `Ticket ID` (int64)
  2. `Customer Name` (object)
  3. `Customer Email` (object)
  4. `Customer Age` (int64)
  5. `Customer Gender` (object)
  6. `Product Purchased` (object) - 42 distinct electronic and appliance products
  7. `Date of Purchase` (object)
  8. `Ticket Type` (object) - 5 balanced classes:
     - `Refund request` (1,752)
     - `Technical issue` (1,747)
     - `Cancellation request` (1,695)
     - `Product inquiry` (1,641)
     - `Billing inquiry` (1,634)
  9. `Ticket Subject` (object)
  10. `Ticket Description` (object) - Customer issue text (contains template tokens like `{product_purchased}` which will be cleaned)
  11. `Ticket Status` (object) - `Pending Customer Response` (2,881), `Open` (2,819), `Closed` (2,769)
  12. `Resolution` (object) - 5,700 nulls (present only for closed tickets)
  13. `Ticket Priority` (object) - `Medium` (2,192), `Critical` (2,129), `High` (2,085), `Low` (2,063) (~25% each)
  14. `Ticket Channel` (object) - `Email` (2,143), `Phone` (2,132), `Social media` (2,121), `Chat` (2,073)
  15. `First Response Time` (object) - 2,819 nulls
  16. `Time to Resolution` (object) - 5,700 nulls
  17. `Customer Satisfaction Rating` (float64) - 5,700 nulls
- **Missing Values**: None in text or label fields (`Ticket Type`, `Ticket Subject`, `Ticket Description`, `Ticket Priority`).
- **Duplicates**: 0 exact duplicates.

---

## 5. Specification Analysis & Resolution of Conflicts

| Specification Area | Doc 01 & 04 Specification | Actual Kaggle Dataset | Resolution |
|---|---|---|---|
| **Ticket Categories** | `billing_payment`, `account_access`, `technical_issue`, `delivery_order`, `subscription`, `product_question`, `security`, `other` | `Refund request`, `Technical issue`, `Cancellation request`, `Product inquiry`, `Billing inquiry` | Create an explicit bidirectional adapter (`dataset_adapter.py`) mapping dataset types to standard system categories while retaining raw labels in metadata. |
| **Ticket Priority** | `low`, `medium`, `high`, `critical` | `Low`, `Medium`, `High`, `Critical` | Direct 1:1 case-normalized mapping. Priority in dataset is uniformly distributed synthetic data; we will train a baseline classifier and combine it with a documented keyword/SLA rules engine for high-reliability triage. |
| **Sentiment** | Pretrained Hugging Face SST-2 | Not present in dataset | Generated on demand using DistilBERT SST-2 (`POSITIVE` / `NEGATIVE`) with confidence scores. |

---

## 6. Current Implementation Status

- **Scaffold**: Complete inventory taken; directories to create: `backend/`, `frontend/`, `models/`, `data/processed/`, `scripts/`.
- **Dependencies**:
  - Python 3.11 environment verified with `fastapi`, `uvicorn`, `scikit-learn`, `supabase`, `groq`, `sentence-transformers`, `transformers`, `torch`, `langgraph`, and `pypdf`.
  - Node.js v22.14.0 and npm 10.9.2 verified for modern React 18+ / Vite frontend.
- **Credentials**: Provided by user (Groq API, Supabase URL, Publishable Key, Secret Service-Role Key, Hugging Face Token). All will be kept securely in `backend/.env` without committing or exposing to frontend.

---

## 7. Recommended Implementation Order

1. **Phase 1: Project Scaffold & Environment Setup**
   - Create monorepo structure: `backend/`, `frontend/`, `models/`, `data/processed/`, `scripts/`.
   - Setup `.env.example` and backend environment configuration.
2. **Phase 2: Database Schema & Supabase Migrations**
   - Execute SQL setup for `profiles`, `tickets`, `knowledge_documents`, `document_chunks` (vector 384), `agent_runs`, `approvals`, `audit_logs`, and vector similarity search RPC.
   - Seed representative real customer support tickets from the Kaggle dataset.
3. **Phase 3: Machine Learning & Sentiment Pipeline**
   - Data cleaning and preprocessing pipeline.
   - Train TF-IDF + LogisticRegression model on ticket classification with stratified evaluation (precision, recall, macro-F1, confusion matrix).
   - Integrate Hugging Face DistilBERT sentiment pipeline.
   - Export model artifacts to `models/`.
4. **Phase 4: RAG Knowledge Base Service**
   - Document upload, text extraction (PDF/TXT/MD), chunking with overlap.
   - Embedding generation via `sentence-transformers/all-MiniLM-L6-v2`.
   - Cosine similarity vector search via Supabase pgvector RPC.
   - Grounded Q&A generation via Groq LLM with strict citation guarantees.
5. **Phase 5: LangGraph Agent & Human-in-the-Loop Workflow**
   - StateGraph definition: triage -> knowledge retrieval -> mock system lookup -> response drafting -> approval pause -> audit log update.
   - Approve / Reject action handler.
6. **Phase 6: FastAPI REST API Endpoints**
   - Health check (`/health`), ticket CRUD, ticket analysis, knowledge upload & query, agent runs, human approvals, analytics aggregates.
7. **Phase 7: Premium Enterprise React Frontend**
   - Pixel-perfect recreation of `UI Dashboard Look.png` using React, TypeScript, Tailwind CSS, Lucide icons, and Recharts.
   - Sidebar navigation: Overview, Inbox, AI Insights, Knowledge Base, Agent Runs, Analytics, Settings.
   - Fully connected to backend APIs (no mock or hardcoded KPIs).
8. **Phase 8: End-to-End Testing & Verification**
   - Backend pytest suite for all endpoints and failure boundaries.
   - Frontend production build verification.
   - Documentation update: README, model cards, audit report.
