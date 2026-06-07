-- Run in Supabase SQL editor. Adjust RLS for production.
--
-- Court discovery: Google Places API key lives ONLY in Supabase Edge Function
-- secrets (GOOGLE_PLACES_API_KEY). The Expo app calls discover-courts via
-- supabase.functions.invoke — never embed provider keys in EXPO_PUBLIC_* env.

create table if not exists public.courts (
  id text primary key,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  type text not null default 'Outdoor',
  address text,
  source text not null default 'manual',
  source_place_id text,
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Migrate existing databases
alter table public.courts add column if not exists address text;
alter table public.courts add column if not exists source text not null default 'manual';
alter table public.courts add column if not exists source_place_id text;
alter table public.courts add column if not exists verified boolean not null default false;
alter table public.courts add column if not exists updated_at timestamptz not null default now();

create unique index if not exists courts_source_place_id_unique
  on public.courts (source, source_place_id);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  court_id text not null references public.courts (id) on delete cascade,
  starts_at timestamptz not null,
  creator_id uuid references auth.users (id)
);

-- Many runs per court allowed. Optional dedupe: one row per creator + court + starts_at.
create unique index if not exists runs_creator_court_starts_unique
  on public.runs (creator_id, court_id, starts_at)
  where creator_id is not null;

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

-- Auth / profiles (apply in Supabase if not already migrated)
-- create table public.profiles (
--   id uuid primary key references auth.users (id) on delete cascade,
--   username text not null unique,
--   created_at timestamptz not null default now()
-- );
-- alter table public.runs add column if not exists creator_id uuid references auth.users (id);
-- alter table public.rsvps add column if not exists user_id uuid references auth.users (id);
-- alter table public.rsvps add column if not exists status text not null default 'going'
--   check (status in ('going', 'maybe'));
-- create unique index if not exists rsvps_run_user_unique on public.rsvps (run_id, user_id);
