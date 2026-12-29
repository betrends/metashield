-- Support team roles, in-dashboard notifications, activity log, settings and
-- sign-in rate limits. Only ADDS things, so it is safe to run BEFORE the new
-- version of the site goes live. Safe to run twice.

-- ── 1. Team roles ──────────────────────────────────────────────────────
-- agent   = handles the cases assigned to them (as before)
-- support = sees only the areas ticked in `permissions`
alter table public.agents add column if not exists role text not null default 'agent';
alter table public.agents add column if not exists permissions text[] not null default '{}';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'agents_role_check') then
    alter table public.agents add constraint agents_role_check check (role in ('agent', 'support'));
  end if;
end $$;

-- ── 2. Notifications shown in the client dashboard ─────────────────────
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  severity text not null default 'info' check (severity in ('info', 'success', 'warning', 'critical')),
  title text not null,
  body text,
  href text,
  dedupe_key text unique,
  read_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "Users can view their own notifications" on public.notifications;
create policy "Users can view their own notifications"
  on public.notifications for select using (auth.uid() = user_id);
-- Created and marked as read by the server only.
-- Lets an open dashboard show them the moment they arrive.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- ── 3. Activity log: who did what in the admin area ────────────────────
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  actor_role text,
  action text not null,
  target_type text,
  target_id text,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
alter table public.audit_log enable row level security;
-- Server-only (no client policies).

-- ── 4. Settings the admin changes from the dashboard ───────────────────
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.app_settings enable row level security;
-- Server-only (no client policies).

-- ── 5. Rate limits (sign-in, sign-up, forms) ───────────────────────────
-- Keys are hashed by the server, so no email or IP address is stored here.
create table if not exists public.rate_limits (
  key text primary key,
  hits integer not null default 0,
  window_start timestamptz not null default now()
);
alter table public.rate_limits enable row level security;

-- Counts one attempt. Returns true while the key is within its limit.
create or replace function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hits integer;
begin
  insert into public.rate_limits as r (key, hits, window_start)
  values (p_key, 1, now())
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return v_hits <= p_limit;
end;
$$;
revoke all on function public.hit_rate_limit(text, integer, integer) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.hit_rate_limit(text, integer, integer) from anon, authenticated;
    grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
  end if;
end $$;
