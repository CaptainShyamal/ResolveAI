# Antigravity Build Sequence

Use the prompts in `/prompts` one at a time. Do not submit all phases in one prompt.

## Before starting
- Create an empty GitHub repository.
- Create Supabase project and Groq API key.
- Download and inspect dataset.
- Create local project folder and open it in Antigravity.
- Copy this entire documentation folder into repository root.

## Phase order
1. Read all docs and produce implementation plan; do not code yet.
2. Scaffold frontend/backend and verify both start.
3. Database schema and ticket CRUD.
4. Dataset adapter, train ML model and expose triage endpoint.
5. Document upload, chunking, embeddings and pgvector search.
6. Groq grounded answer endpoint with citations.
7. LangGraph workflow and human approval.
8. Frontend pages and API integration.
9. Testing, security and polish.
10. Deployment and final audit.

## After every phase
- Ask Antigravity to list files changed.
- Run tests and start the application.
- Fix errors before moving to the next phase.
- Update `docs/IMPLEMENTATION_STATUS.md`.
- Commit a working checkpoint to Git.
