# API Contract

Base path: `/api/v1`

## Health
- `GET /health` — health and dependency status. Do not expose secrets.

## Tickets
- `GET /tickets` — paginated list with search/status/priority/category filters.
- `POST /tickets` — create ticket.
- `GET /tickets/{ticket_id}` — detail.
- `PATCH /tickets/{ticket_id}` — update allowed fields.
- `POST /tickets/{ticket_id}/analyze` — run classification, sentiment and priority prediction.
- `GET /tickets/{ticket_id}/similar` — find semantically similar tickets if implemented.

## Knowledge
- `GET /knowledge/documents`
- `POST /knowledge/documents` — multipart upload.
- `DELETE /knowledge/documents/{document_id}` — admin only.
- `POST /knowledge/query` — question and optional top_k; return answer and source references.

## Agent
- `POST /agent/runs` — create agent run for a ticket.
- `GET /agent/runs` — list runs.
- `GET /agent/runs/{run_id}` — run detail.
- `POST /agent/runs/{run_id}/approve`
- `POST /agent/runs/{run_id}/reject`

## Analytics
- `GET /analytics/overview`
- `GET /analytics/ticket-trends`
- `GET /analytics/category-breakdown`
- `GET /analytics/sentiment-breakdown`
- `GET /analytics/model-metrics`

## Response conventions
- Use Pydantic request/response schemas.
- Return consistent JSON errors.
- Use 401 for unauthenticated, 403 for unauthorized, 404 for missing resource, 422 for validation, 429 for rate limit, 500 for unexpected error, 503 for unavailable dependency.
- Paginate lists.
- Never return stack traces or secrets to clients.
- Include request IDs in logs.
