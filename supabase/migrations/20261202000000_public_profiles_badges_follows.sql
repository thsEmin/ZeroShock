-- ZeroShock — public profiles (unique usernames, optional travel history, badges, bio) and follow graph

create table if not exists public.public_profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,24}$'),
  full_name text not null default '',
  bio text not null default '' check (char_length(bio) <= 220),
  interests text[] not null default '{}',
  avatar_url text,
  banner_color text not null default 'ocean' check (banner_color in ('ocean', 'slate', 'sage', 'indigo', 'terracotta', 'charcoal')),
  show_travel_history boolean not null default true,
  travel_history jsonb not null default '[]'::jsonb,
  unlocked_badges text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists public_profiles_username_idx on public.public_profiles (username);

alter table public.public_profiles enable row level security;
drop policy if exists "public profiles readable by all" on public.public_profiles;
create policy "public profiles readable by all" on public.public_profiles for select using (true);
drop policy if exists "own public profile insert" on public.public_profiles;
create policy "own public profile insert" on public.public_profiles for insert with check (auth.uid() = id);
drop policy if exists "own public profile update" on public.public_profiles;
create policy "own public profile update" on public.public_profiles for update using (auth.uid() = id);
drop policy if exists "own public profile delete" on public.public_profiles;
create policy "own public profile delete" on public.public_profiles for delete using (auth.uid() = id);

create table if not exists public.user_follows (
  follower_id uuid not null references auth.users on delete cascade,
  following_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists user_follows_following_idx on public.user_follows (following_id);

alter table public.user_follows enable row level security;
drop policy if exists "follows readable by all" on public.user_follows;
create policy "follows readable by all" on public.user_follows for select using (true);
drop policy if exists "follow self insert" on public.user_follows;
create policy "follow self insert" on public.user_follows for insert with check (auth.uid() = follower_id);
drop policy if exists "follow self delete" on public.user_follows;
create policy "follow self delete" on public.user_follows for delete using (auth.uid() = follower_id);

-- Helper to derive a guaranteed unique valid username from a user id + optional display name
create or replace function public.default_username_for(p_id uuid, p_name text) returns text
language plpgsql immutable as $$
declare
  v_slug text := left(regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9]+', '', 'g'), 14);
  v_suffix text := left(replace(p_id::text, '-', ''), 6);
begin
  if char_length(v_slug) < 3 then
    return 'traveler_' || v_suffix;
  end if;
  return v_slug || '_' || v_suffix;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    ''
  );
  v_username text := public.default_username_for(new.id, v_name);
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(v_name, ''))
  on conflict (id) do update
    set full_name = coalesce(nullif(btrim(public.profiles.full_name), ''), excluded.full_name);

  insert into public.public_profiles (id, username, full_name)
  values (new.id, v_username, v_name)
  on conflict (id) do nothing;

  return new;
end $$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Backfill any existing users lacking a public_profiles row
insert into public.public_profiles (id, username, full_name)
select
  u.id,
  public.default_username_for(
    u.id,
    coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
  ),
  coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
    ''
  )
from auth.users u
on conflict (id) do nothing;
