-- User reports and account deletion requests (App Store MVP).

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  run_id uuid references public.runs (id) on delete set null,
  reported_user_id uuid references auth.users (id) on delete set null,
  reason text not null,
  details text,
  created_at timestamptz not null default now(),
  constraint reports_target_check check (
    run_id is not null or reported_user_id is not null
  )
);

create index if not exists reports_created_at_idx on public.reports (created_at desc);
create index if not exists reports_run_id_idx on public.reports (run_id);
create index if not exists reports_reported_user_id_idx on public.reports (reported_user_id);

alter table public.reports enable row level security;

drop policy if exists "reports insert own" on public.reports;
create policy "reports insert own" on public.reports
  for insert
  with check (auth.uid() = reporter_id);

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text,
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'failed')),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create unique index if not exists account_deletion_requests_user_pending_unique
  on public.account_deletion_requests (user_id)
  where status = 'pending';

alter table public.account_deletion_requests enable row level security;

drop policy if exists "account_deletion_requests insert own" on public.account_deletion_requests;
create policy "account_deletion_requests insert own" on public.account_deletion_requests
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "account_deletion_requests read own" on public.account_deletion_requests;
create policy "account_deletion_requests read own" on public.account_deletion_requests
  for select
  using (auth.uid() = user_id);
