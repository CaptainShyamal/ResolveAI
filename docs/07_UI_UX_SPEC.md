# UI/UX Specification

## Visual direction
Build a restrained, credible B2B SaaS dashboard. It should look like a mature enterprise support product, not an AI concept landing page.

### Design rules
- Light theme by default.
- White and very light cool-grey surfaces.
- Deep navy/charcoal text.
- One restrained blue accent for primary actions and selected navigation.
- Green/amber/red only for status and severity.
- Thin neutral borders, subtle shadows, 8–12px radii.
- Strong typography hierarchy; consistent 8px spacing system.
- Dense but readable data tables.
- Realistic chart axes, legends and labels.
- No neon gradients, glowing borders, glassmorphism, floating AI orbs, excessive blur, decorative sparkles, giant gradient headings or animated backgrounds.
- Do not use a generated dashboard screenshot as the actual application. Recreate it with real components and data.

## Layout
Left fixed sidebar, top utility bar, main content canvas.

Sidebar:
- ResolveAI wordmark
- Overview
- Inbox
- AI Insights
- Knowledge Base
- Agent Runs
- Analytics
- Settings

Top bar:
- Breadcrumb
- Search
- Date range
- Notifications
- User avatar/menu

## Overview page
- Page title: Support overview
- Subtitle: Monitor customer experience and AI-assisted resolution.
- KPI cards: Total tickets, Open tickets, Critical tickets, Average first response.
- Ticket volume line chart.
- Sentiment donut chart.
- AI operations panel: classifier status/metric, RAG retrieval metric if measured, pending human approvals.
- Priority queue table with ticket ID, subject, category, priority, assignee and updated time.

## Inbox
- Search and filters.
- Status, priority, category and assignee filters.
- Table with sortable columns.
- Ticket detail drawer or page.

## Ticket detail
- Customer message and metadata.
- AI triage results with model provenance.
- Similar tickets if implemented.
- Suggested response.
- Retrieved sources.
- Approve/edit/reject controls for agent recommendation.

## Knowledge Base
- Upload PDF/TXT/MD.
- Document list, ingestion state, chunk count.
- Test-question panel showing answer and cited sources.

## Agent Runs
- Run history, ticket, status, proposed action, approval state.
- Detail view with step timeline and tool outputs.
- Approval/rejection with reviewer note.

## Analytics
- Ticket trend, category distribution, sentiment, priority, resolution time.
- Date filters.
- Show empty states if there is insufficient real data.

## Interaction requirements
Every visible control must work or be clearly disabled with a reason. No dead buttons. Provide loading, empty, error and success states. Use accessible labels, keyboard focus and responsive behaviour.
