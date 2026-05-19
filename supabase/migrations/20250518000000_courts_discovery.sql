-- Court discovery columns and dedupe index for Google Places upserts.
-- Google Places API key: Supabase Edge Function secret only (GOOGLE_PLACES_API_KEY).

alter table public.courts add column if not exists address text;
alter table public.courts add column if not exists source text default 'manual';
alter table public.courts add column if not exists source_place_id text;
alter table public.courts add column if not exists verified boolean default false;
alter table public.courts add column if not exists updated_at timestamptz default now();

update public.courts set source = 'manual' where source is null;
alter table public.courts alter column source set default 'manual';

create unique index if not exists courts_source_place_id_unique
  on public.courts (source, source_place_id);
