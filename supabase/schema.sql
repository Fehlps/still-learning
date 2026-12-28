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

-- Inscrições de Web Push (lembretes de ofensiva a cada 12 horas)
-- RLS ativo sem políticas públicas: acesso restrito exclusivamente à service role do backend (/api/push/*).
create table if not exists public.still_learning_push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  streak integer not null default 0,
  minutes integer not null default 5,
  last_completed_day text,
  timezone_offset integer not null default 180,
  stage integer not null default 1,
  enabled boolean not null default true,
  last_notified_at timestamptz,
  next_reminder_at timestamptz not null default (now() + interval '12 hours'),
  updated_at timestamptz not null default now()
);

alter table public.still_learning_push_subscriptions enable row level security;
