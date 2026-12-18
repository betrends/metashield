-- Card checkouts that were started, so a client whose payment fails or is
-- left unfinished gets one email with a "Try again" button.
--   started → checkout opened on Paystack
--   paid    → payment confirmed (package switched on)
--   failed / abandoned → not completed; notified_at set once the email went
-- Server only: row level security on, no policies.
create table if not exists public.payment_attempts (
  reference text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id text not null,
  amount_kobo integer not null,
  status text not null default 'started',
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
create index if not exists payment_attempts_open_idx on public.payment_attempts (status, created_at);
alter table public.payment_attempts enable row level security;
