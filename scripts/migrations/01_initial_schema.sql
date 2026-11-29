-- ResolveAI Database Migration
-- Run this script in the Supabase SQL Editor (Dashboard > SQL Editor > New query)

-- 1. Enable pgvector extension
create extension if not exists vector;

-- 2. Profiles table
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text,
  email text,
  role text not null default 'agent' check (role in ('admin','agent','analyst')),
  created_at timestamptz not null default now()
);

-- 3. Tickets table
create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text unique not null,
  subject text not null,
  description text not null,
  customer_name text,
  customer_email text,
  customer_age integer,
  customer_gender text,
  product_purchased text,
  category text not null default 'other',
  priority text not null default 'medium' check (priority in ('low','medium','high','critical')),
  sentiment text not null default 'unknown',
  status text not null default 'new' check (status in ('new','open','pending_approval','in_progress','resolved','closed')),
  assignee_id uuid references profiles(id),
  ai_confidence double precision,
  model_version text,
  source text not null default 'manual',
  channel text default 'Email',
  duplicate_group_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 4. Knowledge documents table
create table if not exists knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  original_filename text not null,
  mime_type text not null,
  file_size integer not null default 0,
  status text not null default 'processing' check (status in ('processing', 'indexed', 'failed')),
  chunk_count integer not null default 0,
  uploaded_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- 5. Document chunks table (384-dimensional embeddings for all-MiniLM-L6-v2)
create table if not exists document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references knowledge_documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  embedding vector(384),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(document_id, chunk_index)
);

create index if not exists document_chunks_embedding_idx
on document_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- 6. Agent runs table
create table if not exists agent_runs (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid references tickets(id) on delete set null,
  status text not null default 'pending_approval' check (status in ('running', 'pending_approval', 'approved', 'rejected', 'failed', 'completed')),
  plan jsonb not null default '{}'::jsonb,
  reasoning_steps jsonb not null default '[]'::jsonb,
  retrieved_sources jsonb not null default '[]'::jsonb,
  response_draft text,
  recommended_action text,
  action_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 7. Approvals table
create table if not exists approvals (
  id uuid primary key default gen_random_uuid(),
  agent_run_id uuid not null references agent_runs(id) on delete cascade,
  reviewer_id uuid references profiles(id),
  decision text not null default 'pending' check (decision in ('pending','approved','rejected')),
  reviewer_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

-- 8. Audit logs table
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 9. Vector search RPC function for Cosine Similarity
create or replace function match_document_chunks(
  query_embedding vector(384),
  match_count int default 5
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  metadata jsonb,
  similarity float
)
language sql stable
as $$
  select
    dc.id,
    dc.document_id,
    dc.content,
    dc.metadata,
    1 - (dc.embedding <=> query_embedding) as similarity
  from document_chunks dc
  where dc.embedding is not null
  order by dc.embedding <=> query_embedding
  limit match_count;
$$;
