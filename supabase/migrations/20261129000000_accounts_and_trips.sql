-- ZeroShock — trip dates and alert settings in the profile, detected flights, push tokens,
-- the private ticket-forwarding address, and one rate limiter for every public function.

-- ------------------------------------------------------------------ profiles
alter table public.profiles
  add column if not exists trip_start date,
  add column if not exists trip_end date,
  add column if not exists sync jsonb not null default '{"email": true, "calendar": false}',
  add column if not exists alerts jsonb not null default '{"onBooking": true, "fiveDaysBefore": true, "onLanding": true}';
alter table public.profiles drop constraint if exists profiles_trip_order;
alter table public.profiles add constraint profiles_trip_order check (trip_end >= trip_start);

-- ------------------------------------------------------------ detected flights
-- Written only by the server (from forwarded ticket emails); people read their own.
create table if not exists public.flights (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  flight_number text not null,
  from_iata char(3) not null,
  to_iata char(3) not null,
  dest_iso2 char(2) not null,
  departs_at timestamptz not null,
  arrives_at timestamptz not null,
  departs_on date not null,            -- local date at the departure airport
  sends_alerts boolean not null,       -- only the last outbound flight of a trip does
  reminded_at timestamptz,
  landed_at timestamptz,               -- when the "on landing" alert was sent
  created_at timestamptz not null default now(),
  unique (user_id, flight_number, departs_on)
);
create index if not exists flights_departs on public.flights (departs_at);
create index if not exists flights_arrives on public.flights (arrives_at);
alter table public.flights enable row level security;
drop policy if exists "own flights read" on public.flights;
create policy "own flights read" on public.flights for select using ((select auth.uid()) = user_id);
revoke all on public.flights from anon, authenticated;
grant select on public.flights to authenticated;
grant select, insert, update, delete on public.flights to service_role;

-- ---------------------------------------------------------------- push tokens
create table if not exists public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[^\]]{1,100}\]$'),
  user_id uuid not null references auth.users on delete cascade,
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user on public.push_tokens (user_id);
alter table public.push_tokens enable row level security; -- no policies: only through the functions below
revoke all on public.push_tokens from anon, authenticated;
grant select, insert, update, delete on public.push_tokens to service_role;

-- A phone has one token, so it moves to whoever signed in on it last.
create or replace function public.save_push_token(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.push_tokens as t (token, user_id) values (p_token, auth.uid())
    on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
  -- Keep the ten newest devices.
  delete from public.push_tokens p where p.user_id = auth.uid() and p.token not in (
    select k.token from public.push_tokens k where k.user_id = auth.uid() order by k.updated_at desc, k.token = p_token desc limit 10);
end $$;
create or replace function public.drop_push_token(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid()
$$;
revoke all on function public.save_push_token(text), public.drop_push_token(text) from public, anon;
grant execute on function public.save_push_token(text), public.drop_push_token(text) to authenticated;

-- ------------------------------------------------- private forwarding address
-- Tickets go to <token>@<inbound domain>. The token is the only thing that ties an email to a person.
create table if not exists public.inbound_addresses (
  user_id uuid primary key references auth.users on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
alter table public.inbound_addresses enable row level security; -- no policies
revoke all on public.inbound_addresses from anon, authenticated;
grant select, insert, update, delete on public.inbound_addresses to service_role;

create or replace function public.my_inbound_token() returns text
language plpgsql security definer set search_path = '' as $$
declare
  found_token text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.inbound_addresses (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select a.token into found_token from public.inbound_addresses a where a.user_id = auth.uid();
  return found_token;
end $$;
revoke all on function public.my_inbound_token() from public, anon;
grant execute on function public.my_inbound_token() to authenticated;

-- -------------------------------------------------------------- alerts to send
-- Marks the alerts that are due and returns them, so each is sent at most once even if two runs overlap.
create or replace function public.take_due_alerts()
returns table (kind text, user_id uuid, dest_iso2 text, lang text)
language sql set search_path = '' as $$
  with reminded as (
    update public.flights f set reminded_at = now()
    where f.reminded_at is null and f.sends_alerts
      and f.departs_at > now() + interval '4 days' and f.departs_at <= now() + interval '5 days'
    returning f.user_id, f.dest_iso2
  ),
  landed as (
    update public.flights f set landed_at = now()
    where f.landed_at is null and f.sends_alerts
      and f.arrives_at <= now() and f.arrives_at > now() - interval '3 hours'
    returning f.user_id, f.dest_iso2
  ),
  due as (
    select 'fiveDaysBefore' as kind, r.user_id, r.dest_iso2 from reminded r
    union all
    select 'onLanding', l.user_id, l.dest_iso2 from landed l
  )
  select d.kind, d.user_id, d.dest_iso2::text, p.language
  from due d join public.profiles p on p.id = d.user_id
  where coalesce((p.alerts ->> d.kind)::boolean, true)
$$;
revoke all on function public.take_due_alerts() from public, anon, authenticated;
grant execute on function public.take_due_alerts() to service_role;

-- ------------------------------------------------------------- one rate limiter
-- Counts one request for a feature. Returns null if allowed, otherwise which limit was reached.
-- `p_group` (guests or signed-in users) has its own daily cap, so guests cannot use up everyone's share.
-- A refused request never counts against a wider limit.
create or replace function public.take_slot(
  p_scope text, p_who text, p_per_minute int, p_per_day int,
  p_group text, p_group_per_day int, p_total_per_day int
) returns text language plpgsql set search_path = '' as $$
declare
  minute_key text := to_char(now() at time zone 'utc', 'YYYYMMDDHH24MI');
  day_key text := to_char(now() at time zone 'utc', 'YYYYMMDD');
  step record;
  n int;
begin
  for step in
    select * from (values
      (1, 'minute', p_scope || ':' || p_who || ':m' || minute_key, p_per_minute),
      (2, 'day',    p_scope || ':' || p_who || ':d' || day_key,    p_per_day),
      (3, 'group',  p_scope || ':group:' || p_group || ':d' || day_key, p_group_per_day),
      (4, 'total',  p_scope || ':all:d' || day_key,                p_total_per_day)
    ) as s(pos, name, bucket, cap) order by pos
  loop
    insert into public.guide_usage as u (bucket) values (step.bucket)
      on conflict (bucket) do update set hits = u.hits + 1 returning hits into n;
    if n > step.cap then return step.name; end if;
  end loop;

  if random() < 0.01 then
    delete from public.guide_usage where created_at < now() - interval '2 days';
  end if;
  return null;
end $$;
revoke all on function public.take_slot(text, text, int, int, text, int, int) from public, anon, authenticated;
grant execute on function public.take_slot(text, text, int, int, text, int, int) to service_role;

-- ------------------------------------------------------- answers kept for a while
-- Only for providers whose terms allow it (Ticketmaster events). Google answers are never stored.
create table if not exists public.live_cache (
  key text primary key,
  data jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table public.live_cache enable row level security; -- no policies
revoke all on public.live_cache from anon, authenticated;
grant select, insert, update, delete on public.live_cache to service_role;

-- ---------------------------------------------------------------------- cleanup
-- The app bundles the comparisons, so this table was never filled. Kept if it has any rows.
do $$ begin
  if to_regclass('public.comparisons') is not null and not exists (select 1 from public.comparisons) then
    drop table public.comparisons;
  end if;
end $$;
