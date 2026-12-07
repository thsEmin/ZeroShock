-- ZeroShock — Moderation privacy fixes (found in a security check on 7 Dec 2026).
-- 1. can_post / can_interact answered for any account, so anyone could learn who is suspended or banned.
-- 2. blocked_between answered for any two people, so a signed-in user could learn who blocked whom.
-- 3. Authors of hidden posts could read hidden_by, the id of the moderator who hid them.
-- Who did what stays in admin_audit_log, which only staff can read.

create or replace function public.can_post(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and p_user = auth.uid() and public.effective_status(p_user) = 'active'
$$;
create or replace function public.can_interact(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and p_user = auth.uid() and public.effective_status(p_user) in ('active', 'limited')
$$;
revoke all on function public.can_post(uuid) from public, anon;
revoke all on function public.can_interact(uuid) from public, anon;
grant execute on function public.can_post(uuid) to authenticated;
grant execute on function public.can_interact(uuid) to authenticated;

-- Only about the caller: "did I block them, or did they block me".
create or replace function public.blocked_between(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (p_a = auth.uid() or p_b = auth.uid()) and (public.blocked_by(p_a, p_b) or public.blocked_by(p_b, p_a))
$$;
revoke all on function public.blocked_between(uuid, uuid) from public, anon;
grant execute on function public.blocked_between(uuid, uuid) to authenticated;
revoke all on function public.blocked_by(uuid, uuid) from public, anon, authenticated;

alter table public.community_posts drop column if exists hidden_by;
alter table public.post_comments drop column if exists hidden_by;

create or replace function public.mod_set_hidden(p_type text, p_id uuid, p_hidden boolean, p_reason text default '')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.require_staff();
  v_owner uuid := public.mod_content_owner(p_type, p_id);
begin
  if p_type = 'post' then
    update public.community_posts
    set hidden_at = case when p_hidden then now() end,
        hidden_reason = case when p_hidden then coalesce(p_reason, '') else '' end
    where id = p_id;
  else
    update public.post_comments
    set hidden_at = case when p_hidden then now() end,
        hidden_reason = case when p_hidden then coalesce(p_reason, '') else '' end
    where id = p_id;
  end if;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  perform public.log_action(v_me, case when p_hidden then 'hide' else 'unhide' end, p_type, p_id::text, v_owner, p_reason);
end $$;

create or replace function public.mod_apply_ban(p_actor uuid, p_user uuid, p_banned boolean, p_reason text default '')
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_banned then
    insert into public.account_status (user_id, status, until, reason, updated_by, updated_at)
    values (p_user, 'banned', null, coalesce(p_reason, ''), p_actor, now())
    on conflict (user_id) do update
    set status = 'banned', until = null, reason = excluded.reason, updated_by = excluded.updated_by, updated_at = now();
    update public.community_posts set hidden_at = now(), hidden_reason = 'banned'
    where author_id = p_user and hidden_at is null;
    update public.post_comments set hidden_at = now(), hidden_reason = 'banned'
    where author_id = p_user and hidden_at is null;
  else
    update public.account_status set status = 'active', until = null, reason = coalesce(p_reason, ''),
      updated_by = p_actor, updated_at = now()
    where user_id = p_user;
    update public.community_posts set hidden_at = null, hidden_reason = ''
    where author_id = p_user and hidden_reason = 'banned';
    update public.post_comments set hidden_at = null, hidden_reason = ''
    where author_id = p_user and hidden_reason = 'banned';
  end if;
  perform public.log_action(p_actor, case when p_banned then 'ban' else 'unban' end, 'user', p_user::text, p_user, p_reason);
end $$;
revoke all on function public.mod_apply_ban(uuid, uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.mod_apply_ban(uuid, uuid, boolean, text) to service_role;
