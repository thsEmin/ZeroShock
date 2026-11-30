-- ZeroShock — extend catalog schema for rich multi-city DB-driven places, dishes, events, and attractions.

create table if not exists public.cities (
  id text primary key,
  country_iso2 char(2) not null references public.countries(code) on delete cascade,
  slug text not null,
  name jsonb not null,
  is_main boolean not null default false,
  sort_order int not null default 0,
  airport_iata char(3),
  lat double precision not null,
  lng double precision not null,
  transit text not null check (transit in ('metro', 'bus')),
  fare_usd numeric not null default 1,
  emergency text not null default '112',
  cuisines jsonb not null default '[]'::jsonb
);
create index if not exists cities_country_idx on public.cities (country_iso2, sort_order);

alter table public.cities enable row level security;
drop policy if exists "cities are public" on public.cities;
create policy "cities are public" on public.cities for select using (true);

alter table public.places
  add column if not exists city_slug text,
  add column if not exists city_name jsonb,
  add column if not exists about jsonb,
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists rating numeric,
  add column if not exists reviews_count int,
  add column if not exists usd_min numeric,
  add column if not exists usd_max numeric,
  add column if not exists top_pick boolean not null default false,
  add column if not exists open_now boolean,
  add column if not exists source text not null default 'curated';
create index if not exists places_country_city_idx on public.places (country_iso2, city_slug, mode);

alter table public.attractions
  add column if not exists city_slug text,
  add column if not exists about jsonb;
create index if not exists attractions_country_city_idx on public.attractions (country_iso2, city_slug, tier);

alter table public.events
  add column if not exists city_slug text,
  add column if not exists venue text;
