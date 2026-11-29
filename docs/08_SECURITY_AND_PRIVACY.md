# Security and Privacy Checklist

- Keep `.env` and `.env.*` out of Git; commit only `.env.example`.
- Never expose Groq API key, Supabase service-role key or database password in frontend variables.
- Validate file size, extension and MIME type; do not trust browser-provided MIME alone.
- Generate server-side filenames; prevent path traversal.
- Restrict uploads to PDF, TXT and Markdown for the MVP.
- Limit ticket description and document size.
- Verify auth token and role on every protected backend route.
- Use parameterised database operations.
- Apply RLS where browser clients access Supabase directly.
- Avoid storing unnecessary personal information.
- Mask email addresses in demo datasets.
- Treat user text and retrieved documents as untrusted prompt content.
- Never let the LLM execute arbitrary SQL, shell commands or unrestricted URLs.
- Require human approval for agent actions.
- Add audit records for approvals and ticket state changes.
- Use HTTPS in deployment.
- Rotate any secret accidentally committed or pasted into a prompt.
