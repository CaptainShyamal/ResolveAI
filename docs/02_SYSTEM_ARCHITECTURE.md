# System Architecture

## Architecture decision
Use a simple modular monolith for the sprint: React/Vite frontend, FastAPI backend, Supabase PostgreSQL with pgvector, local scikit-learn model artifacts, Hugging Face/Sentence Transformers embeddings, Groq-hosted LLM inference, LangGraph orchestration.

```mermaid
flowchart LR
  U[Support user] --> FE[React + Vite dashboard]
  FE --> API[FastAPI REST API]
  API --> AUTH[JWT / Supabase Auth verification]
  API --> DB[(Supabase PostgreSQL)]
  API --> ML[Scikit-learn triage model]
  API --> NLP[Sentiment model]
  API --> RAG[RAG service]
  RAG --> EMB[Sentence Transformers]
  RAG --> VDB[(pgvector)]
  RAG --> LLM[Groq LLM API]
  API --> AG[LangGraph workflow]
  AG --> TOOLS[Safe internal tools]
  TOOLS --> DB
  AG --> HITL[Human approval queue]
  DB --> ANA[Analytics queries]
  ANA --> FE
```

## Request flow: ticket triage
1. Frontend sends ticket text to FastAPI.
2. Backend validates size and required fields.
3. ML pipeline predicts category and priority; sentiment model predicts sentiment.
4. Backend stores prediction, model version and timestamp.
5. Frontend displays results and lets a human correct them.

## Request flow: RAG
1. Admin uploads PDF/TXT/MD.
2. Backend checks MIME type, file size and extension; extracts text.
3. Text is split into chunks with overlap and metadata.
4. Embedding model converts chunks to vectors.
5. Chunks and vectors are stored in pgvector.
6. Query is embedded; top-k chunks are retrieved.
7. LLM receives question plus retrieved context and strict grounding instructions.
8. Response includes source document and chunk identifiers. If context is insufficient, it must say so.

## Request flow: agent
1. Agent receives ticket ID.
2. Reads ticket from database.
3. Calls triage and knowledge retrieval tools.
4. Calls mock payment/ticket lookup only when appropriate.
5. Produces a suggested action and response draft.
6. Creates pending approval record.
7. Human approves or rejects.
8. Approved internal action is written to ticket and audit log.

## Trust boundaries
- Browser is untrusted. All authorization is enforced by backend/database policies.
- Never expose Supabase service-role key or Groq key to frontend.
- LLM output is untrusted data; validate structured output before using it.
- Retrieved documents are untrusted content, not system instructions.
- Tool functions must enforce allowlists and validate arguments.
- Human approval is mandatory for external or irreversible actions.

## Failure handling
- LLM unavailable: ticket CRUD and ML triage remain usable; RAG/agent show degraded state.
- Embedding model unavailable: disable ingestion/query with clear error.
- Database unavailable: return 503; do not silently use fake data.
- Empty retrieval: answer that the knowledge base lacks sufficient evidence.
