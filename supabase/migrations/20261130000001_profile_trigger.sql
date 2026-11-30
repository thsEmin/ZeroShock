-- ZeroShock — automatically create a public.profiles row whenever a user signs up in auth.users
-- (email sign-up or Google/Apple OAuth) and backfill any existing auth.users rows missing a profile.

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), '')
  );
begin
  insert into public.profiles (id, full_name)
  values (new.id, v_name)
  on conflict (id) do update
    set full_name = coalesce(nullif(btrim(public.profiles.full_name), ''), excluded.full_name);
  return new;
end $$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill existing users already in auth.users without altering their existing choices.
insert into public.profiles (id, full_name)
select
  u.id,
  coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'name'), '')
  )
from auth.users u
on conflict (id) do update
  set full_name = coalesce(nullif(btrim(public.profiles.full_name), ''), excluded.full_name);
