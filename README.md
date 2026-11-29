# ResolveAI 🤖
### Agentic Enterprise Intelligence & AI-Powered Customer Support Platform

ResolveAI is an AI-powered customer support intelligence platform that combines **Machine Learning, Natural Language Processing, Retrieval-Augmented Generation (RAG), and Agentic AI** to help support teams understand, prioritize, and resolve customer tickets more efficiently.

It combines automated ticket triage, sentiment analysis, policy-grounded answers, and agent workflows with **Human-in-the-Loop (HITL) approval** to keep important decisions under human control.

<p align="center">
  <strong>Automate · Understand · Resolve · With AI + Human Oversight</strong>
</p>

---

## 🚀 Project Highlights

| Capability | Description |
|---|---|
| AI Ticket Triage | Predicts ticket categories using TF-IDF and Logistic Regression |
| Sentiment Analysis | Analyzes customer sentiment using a pretrained DistilBERT model |
| Priority Recommendation | Assigns explainable priority recommendations using rule-based logic |
| Policy RAG | Retrieves relevant company policies and generates grounded answers with citations |
| Agentic Workflow | Orchestrates ticket analysis, knowledge retrieval, and response drafting |
| Human Approval | Allows reviewers to approve or reject proposed internal actions |
| Analytics Dashboard | Displays ticket trends, classifications, sentiment, and model evaluation metrics |

## 🖥️ Application Features

### 1. Support Overview Dashboard
- Monitor total and open tickets.
- View ticket volume trends.
- Analyze customer sentiment distribution.
- Track AI-assisted operations and pending approvals.

### 2. Ticket Inbox & AI Triage
- Create, search, and filter customer support tickets.
- Classify tickets into relevant categories.
- Analyze customer sentiment.
- Recommend ticket priority with explainable reasoning.

### 3. Knowledge Base & RAG
- Upload PDF, TXT, and Markdown policy documents.
- Split documents into smaller text chunks.
- Generate 384-dimensional embeddings using Sentence Transformers.
- Store embeddings in Supabase PostgreSQL with pgvector.
- Retrieve relevant policy sections through semantic similarity search.
- Generate answers grounded in retrieved documents with source citations.
- Return an insufficient-information response when the knowledge base cannot support an answer.

### 4. Agentic Workflow & Human-in-the-Loop
ResolveAI uses an orchestrated workflow to:

1. Load the customer ticket.
2. Analyze its category, sentiment, and priority.
3. Retrieve relevant policy documents.
4. Check the mock payment/order system.
5. Draft a recommended customer response.
6. Request human approval before applying an allowlisted internal action.

Reviewers can approve or reject proposed actions. Approval and rejection decisions are recorded for auditability.

**Important:** External emails and financial transactions are not executed. The external-system integration is simulated for demonstration purposes.

### 5. AI Insights & Analytics
- View held-out classifier evaluation metrics.
- Monitor ticket category distribution.
- Analyze customer sentiment.
- Review daily ticket volume and operational trends.
- Understand model limitations and prediction transparency.

---

## 🏗️ System Architecture

![ResolveAI System Architecture](docs/system-architecture.png)

*High-level architecture of the ResolveAI platform.*

### Architecture Flow

```mermaid
flowchart LR
    U[Support User / Admin] --> FE[React + TypeScript Frontend]

    FE --> API[FastAPI REST API]

    subgraph Backend
        API --> TRIAGE[Ticket Triage]
        API --> SENT[Sentiment Analysis]
        API --> RAG[RAG Pipeline]
        API --> AGENT[Agent Workflow]
    end

    TRIAGE --> ML[TF-IDF + Logistic Regression]
    SENT --> NLP[DistilBERT]
    RAG --> EMB[MiniLM Embeddings]
    EMB --> DB[(Supabase PostgreSQL + pgvector)]
    RAG --> LLM[Groq LLM]
    AGENT --> DB
    AGENT --> LLM
    AGENT --> HITL[Human Approval]
    HITL --> DB
```

### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS |
| UI & Visualization | Recharts, Lucide React |
| Backend | Python, FastAPI, Pydantic |
| Database | Supabase PostgreSQL |
| Vector Search | pgvector |
| Machine Learning | Scikit-learn, TF-IDF, Logistic Regression |
| NLP | Hugging Face Transformers, DistilBERT |
| Embeddings | Sentence Transformers, all-MiniLM-L6-v2 |
| LLM Inference | Groq API |
| Agent Orchestration | LangGraph |
| Deployment | Vercel, Render |

---

## 🧠 Machine Learning & AI Components

| Component | Implementation |
|---|---|
| Ticket Classification | TF-IDF + Logistic Regression |
| Baseline Classifier | Multinomial Naive Bayes |
| Sentiment Analysis | DistilBERT SST-2 |
| Priority Recommendation | Explainable rules-based engine |
| Text Embeddings | all-MiniLM-L6-v2 |
| Vector Database | Supabase pgvector |
| Grounded Generation | RAG + Groq LLM |
| Workflow Orchestration | LangGraph |

### Model Evaluation & Transparency

The ticket classifier is evaluated using a held-out test set and metrics including:

- Accuracy
- Macro F1-score
- Precision
- Recall

The customer-support dataset contains templated descriptions, which limits generalization. The held-out classification accuracy observed in the current implementation is approximately **36.8%**.

Priority recommendations are rule-based rather than produced by a trained priority classifier. Sentiment analysis uses an English positive/negative classification model.

See `docs/MODEL_CARD.md` for further details, where available.

---

## 📁 Project Structure

```text
ResolveAI/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── ml/
│   │   └── rag/
│   ├── tests/
│   ├── .env.example
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── lib/
│   │   └── pages/
│   ├── package.json
│   └── vite.config.ts
│
├── data/
│   ├── raw/
│   ├── processed/
│   └── demo_policies/
│
├── models/
│
├── scripts/
│   ├── migrations/
│   └── seed_database.py
│
└── docs/
    ├── system-architecture.png
    ├── MODEL_CARD.md
    └── ...
```

---

## ⚙️ Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+
- npm
- Supabase project with pgvector enabled
- Groq API key

### 1. Clone the Repository

```bash
git clone https://github.com/CaptainShyamal/ResolveAI.git
cd ResolveAI
```

### 2. Configure the Backend

```bash
cd backend
python -m venv venv
```

Activate the environment:

**Windows**
```bash
venv\Scripts\activate
```

**macOS / Linux**
```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create `backend/.env` using `.env.example` and configure:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_backend_supabase_key
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_available_groq_model
```

Use the variable names expected by the backend configuration. Keep all secret credentials server-side.

Start the API:

```bash
uvicorn app.main:app --reload --port 8000
```

API documentation:

`http://localhost:8000/docs`

### 3. Configure the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

Open:

`http://localhost:5173`

### 4. Database Setup

1. Open your Supabase project.
2. Navigate to SQL Editor.
3. Execute `scripts/migrations/01_initial_schema.sql`.
4. Verify the required tables and `match_document_chunks` function.
5. Configure backend environment variables.

### 5. Train the Ticket Classifier

From the project root:

```bash
python backend/app/ml/dataset_adapter.py
python backend/app/ml/train.py
```

The training pipeline generates the model artifacts and evaluation report.

### 6. Run Tests

Backend:

```bash
pytest backend/tests/test_api.py -v
```

Frontend:

```bash
cd frontend
npm run build
```

---

## 🔐 Security & Responsible AI

ResolveAI incorporates several safeguards:

- Server-side storage of API credentials.
- Document upload validation and file-size limits.
- Grounded RAG responses with source references.
- Explicit insufficient-information handling.
- Human approval before allowlisted internal updates.
- Approval/rejection audit logging.
- Mock external integrations to prevent unintended financial or communication actions.

**Current MVP limitations:** Authentication uses a single-operator demo profile. Production deployment requires complete multi-user authentication, JWT enforcement, and appropriate role-based access controls.

---

## ⚠️ Current Limitations

- The ticket dataset contains templated descriptions and limits classifier generalization.
- Priority recommendations are based on deterministic rules.
- DistilBERT SST-2 is limited to English positive/negative sentiment classification.
- External payment/order integrations are simulated.
- The current authentication setup is intended for demonstration, not production multi-tenant use.

---

## 🛣️ Future Enhancements

- Multi-user authentication and granular RBAC.
- Integration with real CRM and helpdesk platforms.
- Production payment and order-system connectors with strict authorization.
- Improved classification using larger, more representative datasets.
- Multilingual sentiment analysis.
- Advanced agent evaluation and monitoring.
- Automated deployment and observability.

---

## 👨‍💻 Author

**Shyamal Jana**

B.Tech Computer Science & Engineering | VIT-AP University

- GitHub: [@CaptainShyamal](https://github.com/CaptainShyamal)
- Project Repository: [ResolveAI](https://github.com/CaptainShyamal/ResolveAI)

---

<p align="center">
  <strong>ResolveAI — Making Customer Support Smarter, Faster, and More Accountable.</strong>
</p>
