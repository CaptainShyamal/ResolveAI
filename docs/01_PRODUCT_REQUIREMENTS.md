# Product Requirements

## Users and roles
- Admin: manage users, knowledge documents, settings and all tickets.
- Support Agent: view assigned tickets, run AI analysis, review drafts and update tickets.
- Analyst: read tickets and analytics, without changing sensitive settings.

## Main navigation
1. Overview
2. Inbox
3. AI Insights
4. Knowledge Base
5. Agent Runs
6. Analytics
7. Settings

## Ticket fields
id, ticket_number, subject, description, customer_name, customer_email, category, priority, sentiment, status, assignee, created_at, updated_at, resolved_at, ai_confidence, source, duplicate_group_id.

## Ticket statuses
new, open, pending_approval, in_progress, resolved, closed.

## Priorities
low, medium, high, critical.

## Categories
billing_payment, account_access, technical_issue, delivery_order, subscription, product_question, security, other.

## Core user journeys
### Triage
Create/import ticket -> validate -> classify -> sentiment -> priority -> save predictions -> show result and model provenance.

### Knowledge assistant
Upload policy -> extract text -> chunk -> embed -> store -> query -> retrieve top-k chunks -> generate answer constrained to context -> show sources.

### Agent assistance
Select ticket -> inspect ticket -> retrieve policy -> call safe mock tools -> draft response and recommended action -> pause for approval -> after approval update internal ticket state and audit log.

## Non-goals for 4-day MVP
- Real payment processing or refunds.
- Real email sending.
- Multi-tenant enterprise isolation beyond basic role checks.
- Guaranteed autonomous resolution.
- Claims of compliance certification.
