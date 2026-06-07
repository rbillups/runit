-- RSVP status: going (committed) vs maybe (interested)
alter table public.rsvps
  add column if not exists user_id uuid references auth.users (id);

alter table public.rsvps
  add column if not exists status text not null default 'going';

create unique index if not exists rsvps_run_user_unique
  on public.rsvps (run_id, user_id);

alter table public.rsvps
  drop constraint if exists rsvps_status_check;

alter table public.rsvps
  add constraint rsvps_status_check check (status in ('going', 'maybe'));

-- Allow users to change or remove their own RSVPs
drop policy if exists "rsvps update own" on public.rsvps;
create policy "rsvps update own" on public.rsvps
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "rsvps delete own" on public.rsvps;
create policy "rsvps delete own" on public.rsvps
  for delete using (auth.uid() = user_id);
