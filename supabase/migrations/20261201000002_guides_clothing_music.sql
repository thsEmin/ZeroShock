-- ZeroShock — Country cover photos, Explore Clothing & Music items, Local Human Guides, and Guide Messaging.

alter table public.countries
  add column if not exists photo_url text;

-- Clothing & Music discovery items per country & city
create table if not exists public.discover_items (
  id text primary key,
  country_iso2 char(2) not null references public.countries(code) on delete cascade,
  city_slug text,
  city_name jsonb not null,
  kind text not null check (kind in ('clothing', 'music')),
  category text not null,
  title jsonb not null,
  subtitle jsonb not null,
  about jsonb not null,
  area text,
  venue text,
  usd_min numeric not null default 0,
  usd_max numeric,
  website text,
  photo_url text,
  lat double precision,
  lng double precision,
  rating numeric(2,1) default 4.7,
  reviews_count int default 180,
  open_now boolean default true
);
create index if not exists discover_items_country_kind on public.discover_items (country_iso2, kind, city_slug);

alter table public.discover_items enable row level security;
drop policy if exists "discover items public read" on public.discover_items;
create policy "discover items public read" on public.discover_items for select using (true);
revoke all on public.discover_items from anon, authenticated;
grant select on public.discover_items to anon, authenticated;
grant select, insert, update, delete on public.discover_items to service_role;

-- Verified Local Human Guides per country & city
create table if not exists public.local_guides (
  id text primary key,
  country_iso2 char(2) not null references public.countries(code) on delete cascade,
  city_slug text not null,
  city_name jsonb not null,
  name text not null,
  role jsonb not null,
  bio jsonb not null,
  highlights jsonb not null default '[]'::jsonb,
  languages text[] not null default '{}',
  specialties text[] not null default '{}',
  experience_years int not null default 3,
  rating numeric(2,1) not null default 4.9,
  reviews_count int not null default 45,
  hourly_usd numeric not null default 20,
  response_time jsonb not null,
  verified boolean not null default true,
  online boolean not null default true,
  avatar_url text
);
create index if not exists local_guides_country on public.local_guides (country_iso2, city_slug);

alter table public.local_guides enable row level security;
drop policy if exists "local guides public read" on public.local_guides;
create policy "local guides public read" on public.local_guides for select using (true);
revoke all on public.local_guides from anon, authenticated;
grant select on public.local_guides to anon, authenticated;
grant select, insert, update, delete on public.local_guides to service_role;

-- 1-on-1 Direct Messages between signed-in users and local guides
create table if not exists public.guide_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  guide_id text not null references public.local_guides(id) on delete cascade,
  sender text not null check (sender in ('user', 'guide')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists guide_messages_user_guide on public.guide_messages (user_id, guide_id, created_at);

alter table public.guide_messages enable row level security;
drop policy if exists "own guide messages" on public.guide_messages;
create policy "own guide messages" on public.guide_messages
  for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
revoke all on public.guide_messages from anon, authenticated;
grant select, insert, delete on public.guide_messages to authenticated;
grant select, insert, update, delete on public.guide_messages to service_role;
