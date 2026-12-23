-- Reminders to clients who paid for a package but haven't added an account
-- yet (up to three per package period). Reuses package_reminders, which
-- makes sure each one is sent once. Nothing is deleted.
alter table public.package_reminders drop constraint if exists package_reminders_kind_check;
alter table public.package_reminders
  add constraint package_reminders_kind_check
  check (kind in ('ending_soon', 'ended', 'add_account_1', 'add_account_2', 'add_account_3'));
