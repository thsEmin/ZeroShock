-- ZeroShock — Instagram-style usernames chosen at sign-up, private accounts with follow requests.
-- Friends are people who follow each other; that needs no table of its own.

-- ------------------------------------------------------------------ usernames
-- Same rules as Instagram: 1–30 characters, lowercase letters, numbers, periods and underscores,
-- no period at the start or end and no two periods in a row. Usernames are stored lowercase, so
-- "Aysel" and "aysel" are the same name.
create or replace function public.is_valid_username(u text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select coalesce(u ~ '^[a-z0-9._]{1,30}$' and left(u, 1) <> '.' and right(u, 1) <> '.' and position('..' in u) = 0, false)
$$;

alter table public.public_profiles drop constraint if exists public_profiles_username_check;
-- NOT VALID: existing names are kept even if they break the new rules; they are checked when changed.
alter table public.public_profiles
  add constraint public_profiles_username_check check (public.is_valid_username(username)) not valid;

alter table public.public_profiles
  add column if not exists is_private boolean not null default false,
  -- false while the account still has the name made up for it at sign-up: the app then asks for one.
  add column if not exists username_chosen boolean not null default false;

-- Names people changed by hand count as chosen.
update public.public_profiles p
set username_chosen = true
where not p.username_chosen
  and p.username !~ ('_' || left(replace(p.id::text, '-', ''), 6) || '$');

-- Names of the bundled community travelers are taken too.
create or replace function public.check_username_free() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.community_profiles c where c.username = new.username) then
    raise exception 'username % is taken', new.username using errcode = '23505';
  end if;
  return new;
end $$;
drop trigger if exists public_profiles_username_free on public.public_profiles;
create trigger public_profiles_username_free
  before insert or update of username on public.public_profiles
  for each row execute function public.check_username_free();

-- For the sign-up form: is this name valid and free? Open to guests, answers only true or false.
create or replace function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_valid_username(p_username)
    and not exists (select 1 from public.public_profiles p where p.username = p_username and p.id is distinct from auth.uid())
    and not exists (select 1 from public.community_profiles c where c.username = p_username)
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- New accounts take the username given at sign-up. If it is missing, invalid or was taken in the
-- meantime, they get a made-up one and the app asks them to choose (username_chosen = false).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    ''
  );
  v_wanted text := lower(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')));
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(v_name, ''))
  on conflict (id) do update
    set full_name = coalesce(nullif(btrim(public.profiles.full_name), ''), excluded.full_name);

  if public.is_valid_username(v_wanted) then
    begin
      insert into public.public_profiles (id, username, full_name, username_chosen)
      values (new.id, v_wanted, v_name, true)
      on conflict (id) do nothing;
      return new;
    exception when unique_violation then
      null; -- taken: fall through to a made-up name
    end;
  end if;

  insert into public.public_profiles (id, username, full_name)
  values (new.id, public.default_username_for(new.id, v_name), v_name)
  on conflict (id) do nothing;
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- ------------------------------------------------------- private accounts
create table if not exists public.follow_requests (
  requester_id uuid not null references auth.users on delete cascade,
  target_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (requester_id, target_id),
  check (requester_id <> target_id)
);
create index if not exists follow_requests_target_idx on public.follow_requests (target_id);

alter table public.follow_requests enable row level security;
grant select, insert, delete on public.follow_requests to authenticated;
-- Only the two people involved see a request.
drop policy if exists "requests visible to both sides" on public.follow_requests;
create policy "requests visible to both sides" on public.follow_requests
  for select using (auth.uid() in (requester_id, target_id));
-- Only to private accounts you don't already follow.
drop policy if exists "request a private account" on public.follow_requests;
create policy "request a private account" on public.follow_requests
  for insert with check (
    auth.uid() = requester_id
    and exists (select 1 from public.public_profiles p where p.id = target_id and p.is_private)
    and not exists (select 1 from public.user_follows f where f.follower_id = requester_id and f.following_id = target_id)
  );
-- The sender cancels, the receiver declines.
drop policy if exists "cancel or decline a request" on public.follow_requests;
create policy "cancel or decline a request" on public.follow_requests
  for delete using (auth.uid() in (requester_id, target_id));

-- Private accounts can only be followed through an accepted request.
drop policy if exists "follow self insert" on public.user_follows;
create policy "follow self insert" on public.user_follows
  for insert with check (
    auth.uid() = follower_id
    and not exists (select 1 from public.public_profiles p where p.id = following_id and p.is_private)
  );
-- Followers can be removed by the person they follow, too (needed for private accounts).
drop policy if exists "follow self delete" on public.user_follows;
create policy "follow self delete" on public.user_follows
  for delete using (auth.uid() in (follower_id, following_id));

create or replace function public.accept_follow_request(p_requester uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.follow_requests where requester_id = p_requester and target_id = auth.uid();
  if not found then
    raise exception 'no such follow request' using errcode = 'P0002';
  end if;
  insert into public.user_follows (follower_id, following_id)
  values (p_requester, auth.uid())
  on conflict do nothing;
end $$;
revoke all on function public.accept_follow_request(uuid) from public, anon;
grant execute on function public.accept_follow_request(uuid) to authenticated;

-- Turning an account public accepts everyone still waiting, as on TikTok.
create or replace function public.accept_requests_when_public() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.is_private and not new.is_private then
    insert into public.user_follows (follower_id, following_id)
    select r.requester_id, r.target_id from public.follow_requests r where r.target_id = new.id
    on conflict do nothing;
    delete from public.follow_requests where target_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists public_profiles_went_public on public.public_profiles;
create trigger public_profiles_went_public
  after update of is_private on public.public_profiles
  for each row execute function public.accept_requests_when_public();

-- ------------------------------------------------- username change limit
-- As on Instagram: a username can be changed at most twice in 14 days. Picking the first real
-- name (replacing the made-up one) does not count.
create table if not exists public.username_changes (
  user_id uuid not null references auth.users on delete cascade,
  old_username text not null,
  changed_at timestamptz not null default now()
);
create index if not exists username_changes_user_idx on public.username_changes (user_id, changed_at desc);
alter table public.username_changes enable row level security;
revoke all on public.username_changes from anon, authenticated;

create or replace function public.limit_username_changes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_recent timestamptz[];
begin
  if new.username is not distinct from old.username or not old.username_chosen then
    return new;
  end if;
  select array_agg(c.changed_at order by c.changed_at) into v_recent
  from public.username_changes c
  where c.user_id = old.id and c.changed_at > now() - interval '14 days';
  if coalesce(array_length(v_recent, 1), 0) >= 2 then
    -- detail: when the next change is allowed (the app shows this date).
    raise exception 'username_change_limit'
      using errcode = 'P0001', detail = (v_recent[array_length(v_recent, 1) - 1] + interval '14 days')::text;
  end if;
  insert into public.username_changes (user_id, old_username) values (old.id, old.username);
  return new;
end $$;
drop trigger if exists public_profiles_username_limit on public.public_profiles;
create trigger public_profiles_username_limit
  before update of username on public.public_profiles
  for each row execute function public.limit_username_changes();
