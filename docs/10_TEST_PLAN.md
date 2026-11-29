# Test Plan and Definition of Done

## Backend tests
- Ticket create/read/update.
- Invalid priority/status rejected.
- Unauthenticated protected route rejected.
- Agent cannot approve own action if policy disallows it.
- RAG empty retrieval returns an uncertainty response.
- Upload rejects unsupported extension and oversized file.
- Agent rejection never changes ticket status.
- Agent approval updates only allowlisted internal fields.

## ML tests
- Model loads successfully.
- Training/test split is reproducible.
- Prediction schema is valid.
- Metrics are computed from held-out data.
- Unknown or empty text handled safely.

## Frontend tests/manual QA
- Sidebar navigation works.
- Search and filters work.
- Tables paginate.
- Forms validate.
- Loading/empty/error states appear.
- Responsive layout works at desktop and mobile widths.
- No console errors.
- No placeholder button appears functional when it is not.

## Definition of done
A feature is complete only when it is connected end-to-end, tested, has error handling, and its behaviour is documented. A static UI or hardcoded demo response does not count as implementation.
