-- Run in Supabase SQL editor. Adjust RLS for production.

create table if not exists public.courts (
  id text primary key,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  type text not null default 'Outdoor'
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  court_id text not null references public.courts (id) on delete cascade,
  starts_at timestamptz not null
);

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs (id) on delete cascade
);

create index if not exists runs_court_starts_idx on public.runs (court_id, starts_at);
create index if not exists rsvps_run_id_idx on public.rsvps (run_id);

-- In Dashboard → Database → Replication, enable supabase_realtime for `runs` and `rsvps`.

-- Permissive policies for local dev (tighten before shipping)
alter table public.courts enable row level security;
alter table public.runs enable row level security;
alter table public.rsvps enable row level security;

create policy "courts read" on public.courts for select using (true);
create policy "runs read" on public.runs for select using (true);
create policy "runs insert" on public.runs for insert with check (true);
create policy "rsvps read" on public.rsvps for select using (true);
create policy "rsvps insert" on public.rsvps for insert with check (true);
