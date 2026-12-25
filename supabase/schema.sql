-- Database setup for a NEW Supabase project.
-- Paste this into the Supabase dashboard (SQL Editor) and run it once.
-- Skip it if you restored the original project: its tables already work with the app.

create extension if not exists vector with schema extensions;

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  file_size bigint,
  content_type text,
  created_at timestamptz not null default now()
);

create table if not exists public.document_embeddings (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.files (id) on delete cascade,
  content text not null,
  embedding vector(3072) not null, -- the size gemini-embedding-001 returns
  created_at timestamptz not null default now()
);

create index if not exists document_embeddings_file_id_idx
  on public.document_embeddings (file_id);

-- Finds the chunks closest in meaning to a question.
create or replace function public.match_documents(
  query_embedding vector(3072),
  match_threshold double precision,
  match_count integer
)
returns table (id uuid, file_id uuid, content text, similarity double precision)
language sql
stable
set search_path = public, extensions
as $$
  select
    chunk.id,
    chunk.file_id,
    chunk.content,
    1 - (chunk.embedding <=> query_embedding) as similarity
  from public.document_embeddings as chunk
  where 1 - (chunk.embedding <=> query_embedding) > match_threshold
  order by chunk.embedding <=> query_embedding
  limit match_count;
$$;

-- Only the app's server, which uses the service role or secret key, may touch this data.
alter table public.files enable row level security;
alter table public.document_embeddings enable row level security;

revoke all on public.files, public.document_embeddings from anon, authenticated;
revoke execute on function public.match_documents from public, anon, authenticated;

grant select, insert, update, delete on public.files, public.document_embeddings to service_role;
grant execute on function public.match_documents to service_role;
