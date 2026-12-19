-- Monthly compliance checks for protected accounts.
--
-- monthly_checks: one row per protected account per month (due_on = the
-- client's package date that month). The client answers 8 yes/no
-- questions (answers, submitted_at); the team then confirms the account is
-- still live or notes a problem (team_status, team_note). notified_at /
-- reminded_at record the "check due" and 7-day reminder emails so each is
-- sent once.
--
-- team_check_bookings: from the 1st of each month a client can book one
-- monthly team check (a time for the team to go through their accounts).
--
-- monthly_check_settings: the day this was switched on, so existing
-- clients' first check is their next package date, not an old one.
--
-- Clients can read their own rows; only the server (service role) writes.

create table if not exists public.monthly_checks (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  due_on date not null,
  answers jsonb,
  submitted_at timestamptz,
  team_status text not null default 'waiting' check (team_status in ('waiting', 'confirmed', 'issue')),
  team_note text,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  notified_at timestamptz,
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (account_id, due_on)
);

create index if not exists monthly_checks_user_idx on public.monthly_checks (user_id);
create index if not exists monthly_checks_due_idx on public.monthly_checks (due_on);

alter table public.monthly_checks enable row level security;

drop policy if exists "Clients can view their own monthly checks" on public.monthly_checks;
create policy "Clients can view their own monthly checks"
  on public.monthly_checks for select
  using (auth.uid() = user_id);

create table if not exists public.team_check_bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  slot_at timestamptz not null,
  client_note text,
  status text not null default 'booked' check (status in ('booked', 'done', 'missed', 'cancelled')),
  team_note text,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, month)
);

create index if not exists team_check_bookings_slot_idx on public.team_check_bookings (slot_at);

alter table public.team_check_bookings enable row level security;

drop policy if exists "Clients can view their own team check bookings" on public.team_check_bookings;
create policy "Clients can view their own team check bookings"
  on public.team_check_bookings for select
  using (auth.uid() = user_id);

create table if not exists public.monthly_check_settings (
  id integer primary key default 1 check (id = 1),
  started_on date not null default ((now() at time zone 'Africa/Lagos')::date)
);

insert into public.monthly_check_settings (id) values (1) on conflict (id) do nothing;

alter table public.monthly_check_settings enable row level security;
