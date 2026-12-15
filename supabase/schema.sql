-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emoji text not null default '✅',
  color text not null default '#22c55e',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  log_date date not null,
  created_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

create index if not exists idx_habit_logs_habit_date
  on public.habit_logs (habit_id, log_date desc);

-- Enable Row Level Security (API routes use SUPABASE_SERVICE_ROLE_KEY on the server)
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
