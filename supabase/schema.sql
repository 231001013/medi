-- MediGuide AI — run once in Supabase Dashboard → SQL Editor → New query → Run
-- Project: https://zisbjuvqdemcceqfvtzk.supabase.co

create table if not exists public.reports (
  id text primary key,
  session_id text not null,
  name text not null,
  size bigint not null default 0,
  type text not null default '',
  category text not null,
  uploaded_at timestamptz not null default now(),
  status text not null default 'analysed',
  analysis jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id text primary key,
  session_id text not null,
  title text not null default 'New Conversation',
  last_message text not null default '',
  updated_at timestamptz not null default now(),
  report_id text references public.reports (id) on delete set null,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists reports_session_id_idx on public.reports (session_id);
create index if not exists conversations_session_id_idx on public.conversations (session_id);
create index if not exists conversations_updated_at_idx on public.conversations (updated_at desc);

alter table public.reports enable row level security;
alter table public.conversations enable row level security;

-- Demo policies: anyone with the publishable key can read/write.
-- Replace with auth.uid()-based policies before any real patient data.

drop policy if exists "reports_anon_all" on public.reports;
create policy "reports_anon_all"
  on public.reports
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "conversations_anon_all" on public.conversations;
create policy "conversations_anon_all"
  on public.conversations
  for all
  to anon, authenticated
  using (true)
  with check (true);
