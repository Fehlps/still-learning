-- Execute este SQL no SQL Editor do projeto Supabase da família Still
-- Cria a tabela isolada `still_learning_progress` com Row Level Security (RLS),
-- sem conflito com as tabelas do Still Price ou Still Platform.

create table if not exists public.still_learning_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  profile jsonb not null default '{}'::jsonb,
  srs_en jsonb not null default '{}'::jsonb,
  srs_es jsonb not null default '{}'::jsonb,
  lessons jsonb not null default '{}'::jsonb,
  stories_done jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.still_learning_progress enable row level security;

create policy "Still Learning: view own progress"
  on public.still_learning_progress
  for select
  using (auth.uid() = user_id);

create policy "Still Learning: insert own progress"
  on public.still_learning_progress
  for insert
  with check (auth.uid() = user_id);

create policy "Still Learning: update own progress"
  on public.still_learning_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Still Learning: users delete own progress"
  on public.still_learning_progress
  for delete
  using (auth.uid() = user_id);
