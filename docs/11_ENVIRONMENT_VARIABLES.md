# Environment Variables

## Backend `.env` (server only)
```env
APP_ENV=development
APP_SECRET_KEY=replace_with_random_secret
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=server_only_secret
SUPABASE_JWT_SECRET=only_if_required_by_chosen_auth_verification
GROQ_API_KEY=your_groq_key
GROQ_MODEL=choose_a_current_model_available_in_your_Groq_console
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
FRONTEND_ORIGIN=http://localhost:5173
MAX_UPLOAD_MB=10
```

## Frontend `.env.local`
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=public_anon_or_publishable_key
```

Never put service-role keys, database passwords, JWT signing secrets or Groq keys in `VITE_` variables. Frontend variables are visible to users.

Use `.env.example` with placeholders only. Do not ask Antigravity to invent credentials or commit actual `.env` files.
