-- ZeroShock — countries and places a traveller has been to (country badges).
-- Only the visit is stored, never coordinates. Private to the owner; what others see is the
-- earned badges and travel history on public_profiles.
create table if not exists public.user_visits (
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('country', 'place')),
  key text not null check (char_length(key) between 2 and 120),
  visited_at timestamptz not null default now(),
  primary key (user_id, kind, key)
);

alter table public.user_visits enable row level security;
revoke all on public.user_visits from anon;
grant select, insert, delete on public.user_visits to authenticated;
drop policy if exists "own visits read" on public.user_visits;
create policy "own visits read" on public.user_visits for select using (auth.uid() = user_id);
drop policy if exists "own visits insert" on public.user_visits;
create policy "own visits insert" on public.user_visits for insert with check (auth.uid() = user_id);
drop policy if exists "own visits delete" on public.user_visits;
create policy "own visits delete" on public.user_visits for delete using (auth.uid() = user_id);
