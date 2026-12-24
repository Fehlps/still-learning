-- Execute este SQL no SQL Editor do seu projeto Supabase
-- Ele cria a tabela de progresso do Still Learning com Row Level Security (RLS)

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  profile jsonb not null default '{}'::jsonb,
  srs_en jsonb not null default '{}'::jsonb,
  srs_es jsonb not null default '{}'::jsonb,
  lessons jsonb not null default '{}'::jsonb,
  stories_done jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_progress enable row level security;

create policy "Users can view their own progress"
  on public.user_progress
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own progress"
  on public.user_progress
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own progress"
  on public.user_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
