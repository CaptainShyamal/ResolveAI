# Deployment Plan

## Frontend — Vercel
1. Push repository to GitHub.
2. Import the frontend directory/project into Vercel.
3. Set build command `npm run build`.
4. Set output directory `dist`.
5. Add `VITE_API_BASE_URL` pointing to deployed backend.
6. Deploy and test all routes.

Official docs: https://vercel.com/docs

## Backend — Render
1. Create a Web Service from GitHub.
2. Select the backend root directory if monorepo.
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add backend environment variables in Render dashboard.
6. Configure CORS for the exact Vercel frontend origin.
7. Deploy and test `/health` and `/docs`.

Official FastAPI deployment guide: https://render.com/docs/deploy-fastapi

## Supabase
- Create project and database.
- Enable pgvector.
- Run migration SQL.
- Configure auth redirect URLs if Supabase Auth is used.
- Copy project URL and the appropriate anon/publishable key.
- Keep service-role key server-side only.

Official docs: https://supabase.com/docs/guides/getting-started

## Production smoke tests
- Sign in.
- Create and update ticket.
- Run triage.
- Upload document.
- Ask RAG question and verify source citation.
- Run agent and reject an action.
- Run agent and approve an internal action.
- Confirm analytics reflect database records.
- Confirm secrets are absent from browser bundles and Git history.
