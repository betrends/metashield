-- Closes gaps in who can read and change what. Run this AFTER the new
-- version of the site is live. Safe to run twice.

-- ── 1. Profiles: clients may change their name and phone, nothing else ─
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- ── 2. Accounts: changing the username or platform needs a new check ───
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
  elsif new.handle is distinct from old.handle or new.platform is distinct from old.platform then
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

-- ── 3. Screenshots: uploads only through the site, which checks them ───
drop policy if exists "Anyone can upload screenshots" on storage.objects;

-- ── 4. Staff contact details are no longer readable by every client ────
drop policy if exists "Authenticated users can view active agents" on public.agents;

-- ── 5. Two-step sign-in is enforced by the database too ────────────────
-- Someone who turned on two-step sign-in can't read or change their data
-- with only a password.
create or replace function public.mfa_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = auth.uid() and f.status = 'verified'
    );
$$;
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'accounts', 'cases', 'case_timeline_events', 'messages', 'documents',
    'subscriptions', 'invoices', 'health_checks', 'protection_checklist', 'notifications'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "Two-step sign-in completed" on public.%I', t);
      execute format(
        'create policy "Two-step sign-in completed" on public.%I as restrictive for all to authenticated using ((select public.mfa_ok())) with check ((select public.mfa_ok()))',
        t
      );
    end if;
  end loop;
end $$;
