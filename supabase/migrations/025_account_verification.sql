-- Account verification: the team checks each newly added account is live
-- on Instagram/Facebook before it counts as protected.
--   pending  → added, waiting for the team's check ("Checking")
--   verified → live; covered by the package (if within its limits)
--   rejected → deactivated, disabled or doesn't exist; not covered
-- Accounts that already exist are marked verified, so current clients keep
-- their protection. Only the server (service role) can change these fields.

alter table public.accounts add column if not exists verification text not null default 'verified';
alter table public.accounts alter column verification set default 'pending';
alter table public.accounts add column if not exists verification_note text;
alter table public.accounts add column if not exists verified_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_verification_check') then
    alter table public.accounts
      add constraint accounts_verification_check check (verification in ('pending', 'verified', 'rejected'));
  end if;
end $$;

-- Clients can't verify their own accounts: anything they add starts as
-- pending, and their edits never change the verification fields.
create or replace function public.guard_account_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.verification := 'pending';
    new.verification_note := null;
    new.verified_at := null;
  else
    new.verification := old.verification;
    new.verification_note := old.verification_note;
    new.verified_at := old.verified_at;
  end if;
  return new;
end;
$$;

drop trigger if exists accounts_guard_verification on public.accounts;
create trigger accounts_guard_verification
  before insert or update on public.accounts
  for each row execute function public.guard_account_verification();

-- Package limits: rejected accounts no longer use up a slot.
create or replace function public.enforce_account_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kind  text := public.account_kind(new.platform);
  v_plan  text;
  v_limit integer;
  v_count integer;
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  select s.plan_id into v_plan
  from public.subscriptions s
  where s.user_id = new.user_id
    and s.status in ('active', 'trial')
    and (s.renews_on is null or s.renews_on >= current_date)
  order by s.created_at desc
  limit 1;

  if v_plan is null then
    raise exception 'ACCOUNT_LIMIT: a package is needed to save accounts'
      using errcode = 'P0001';
  end if;

  v_limit := public.package_account_limit(v_plan, v_kind);

  select count(*) into v_count
  from public.accounts a
  where a.user_id = new.user_id
    and public.account_kind(a.platform) = v_kind
    and a.verification <> 'rejected'
    and (tg_op = 'INSERT' or a.id <> new.id);

  if v_count >= v_limit then
    raise exception 'ACCOUNT_LIMIT: package % allows % % account(s)', v_plan, v_limit, v_kind
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;
