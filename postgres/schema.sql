-- Arkhe uses OpenAI text-embedding-3-small (1536 dimensions).
create extension if not exists vector with schema public;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  source text,
  chunk_index integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  embedding public.vector(1536),
  created_at timestamptz not null default now()
);

create table if not exists public.document_sources (
  source text primary key,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_embedding_idx
  on public.documents using hnsw (embedding public.vector_cosine_ops);
create index if not exists documents_source_idx on public.documents (source);

revoke all on public.documents, public.document_sources from public;
