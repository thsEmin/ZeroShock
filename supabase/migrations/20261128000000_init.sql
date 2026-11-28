-- ZeroShock — initial schema (Supabase / Postgres)

-- User profile (one row per auth user)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  language text not null default 'az' check (language in ('az', 'en', 'ru')),
  home_iso2 char(2) not null default 'AZ',
  dest_iso2 char(2) not null default 'JP',
  traveler_type text not null default 'tourist' check (traveler_type in ('tourist', 'student', 'expat')),
  diets text[] not null default '{}',
  saved jsonb not null default '{"restaurants": [], "events": [], "routes": []}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile write" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

-- Pre-generated cultural comparisons (batch-generated with Claude, read-only for clients)
create table if not exists public.comparisons (
  home_iso2 char(2) not null,
  dest_iso2 char(2) not null,
  lang text not null,
  version int not null default 1,
  data jsonb not null,
  model text,
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (home_iso2, dest_iso2, lang, version),
  check (home_iso2 <> dest_iso2)
);
alter table public.comparisons enable row level security;
create policy "comparisons are public" on public.comparisons for select using (true);

-- Knowledge base for the RAG guide (keyword search now; add pgvector embeddings later)
create table if not exists public.kb_chunks (
  id bigint generated always as identity primary key,
  country_iso2 char(2) not null,
  topic text not null,
  title text not null,
  text text not null,
  source_url text,
  fts tsvector generated always as (to_tsvector('simple', title || ' ' || text)) stored
);
create index if not exists kb_chunks_fts on public.kb_chunks using gin (fts);
create index if not exists kb_chunks_country on public.kb_chunks (country_iso2);
alter table public.kb_chunks enable row level security;
create policy "kb is public" on public.kb_chunks for select using (true);

-- Seed: a few Japan entries so the guide works on day one
insert into public.kb_chunks (country_iso2, topic, title, text) values
  ('JP', 'tipping', 'Japan: tipping', 'Tipping is not customary in Japan. Service is included; leaving money may lead staff to return it. Say "gochisousama deshita" to thank restaurant staff.'),
  ('JP', 'sim', 'Japan: SIM cards and eSIM', 'Tourist SIM cards and eSIMs are sold at Narita and Haneda airports and electronics stores. A passport may be required. Buying an eSIM online before departure is the easiest option.'),
  ('JP', 'transit', 'Tokyo: metro tickets and IC cards', 'Suica and PASMO IC cards work on Tokyo trains, metro and buses. Buy and top up with cash at station machines and tap at the gates. Single metro fares are usually 180–330 JPY depending on distance.'),
  ('JP', 'emergency', 'Japan: emergency numbers', 'Police: 110. Ambulance and fire: 119. Calls are free from any phone. Keep your embassy contact saved.'),
  ('JP', 'payments', 'Japan: cash and cards', 'Credit cards are accepted in large shops, hotels and chain restaurants, but many small restaurants and shrines are cash-only. Carry some yen; 7-Eleven ATMs accept foreign cards.'),
  ('JP', 'etiquette', 'Japan: everyday etiquette', 'Do not talk on the phone on trains, keep voices low, do not eat while walking, remove shoes where indicated, and never stick chopsticks upright in rice.')
on conflict do nothing;
