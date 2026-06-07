-- Allow many runs per court; prevent duplicate posts by same user at same time.
alter table public.runs
  add column if not exists creator_id uuid references auth.users (id);

create unique index if not exists runs_creator_court_starts_unique
  on public.runs (creator_id, court_id, starts_at)
  where creator_id is not null;
