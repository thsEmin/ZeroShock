-- ZeroShock — Moderation: staff roles, reports, blocking, hidden content, account limits and an audit log.
--
-- Who is staff lives in public.staff_members, which only the service role can change:
--   insert into public.staff_members (user_id, role) values ('<uuid>', 'admin');
-- Moderators handle reports, hide content, warn, limit and suspend. Admins can also delete content,
-- ban (through the `admin` edge function, which also blocks sign-in) and delete accounts.

-- ------------------------------------------------------------------ staff
create table if not exists public.staff_members (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('admin', 'moderator')),
  created_at timestamptz not null default now()
);
alter table public.staff_members enable row level security;
revoke all on public.staff_members from anon, authenticated;

create or replace function public.staff_role(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff_members where user_id = p_user
$$;
revoke all on function public.staff_role(uuid) from public, anon, authenticated;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_members where user_id = auth.uid())
$$;
grant execute on function public.is_staff() to anon, authenticated;

create or replace function public.my_staff_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff_members where user_id = auth.uid()
$$;
revoke all on function public.my_staff_role() from public, anon;
grant execute on function public.my_staff_role() to authenticated;

/** Raises unless the caller is staff; with p_admin, unless the caller is an admin. */
create or replace function public.require_staff(p_admin boolean default false) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_role text := public.staff_role(auth.uid());
begin
  if v_role is null or (p_admin and v_role <> 'admin') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return auth.uid();
end $$;
revoke all on function public.require_staff(boolean) from public, anon, authenticated;

-- ------------------------------------------------------------------ audit log
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users on delete set null,     -- null: done automatically
  action text not null,
  target_type text,
  target_id text,
  target_user_id uuid,                                         -- no FK: kept after the account is gone
  reason text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
create index if not exists admin_audit_log_target_user_idx on public.admin_audit_log (target_user_id, created_at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
drop policy if exists "audit log staff read" on public.admin_audit_log;
create policy "audit log staff read" on public.admin_audit_log for select using (public.is_staff());

create or replace function public.log_action(
  p_actor uuid, p_action text, p_type text, p_id text, p_user uuid, p_reason text, p_details jsonb default '{}'::jsonb
) returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, target_user_id, reason, details)
  values (p_actor, p_action, p_type, p_id, p_user, coalesce(p_reason, ''), coalesce(p_details, '{}'::jsonb))
$$;
revoke all on function public.log_action(uuid, text, text, text, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.log_action(uuid, text, text, text, uuid, text, jsonb) to service_role;

-- ------------------------------------------------------------------ account status
create table if not exists public.account_status (
  user_id uuid primary key references auth.users on delete cascade,
  status text not null check (status in ('active', 'limited', 'suspended', 'banned')),
  until timestamptz,                -- null: until changed by staff
  reason text not null default '',
  updated_by uuid references auth.users on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.account_status enable row level security;
revoke all on public.account_status from anon, authenticated;
grant select on public.account_status to authenticated;
drop policy if exists "account status own or staff" on public.account_status;
create policy "account status own or staff" on public.account_status
  for select using (auth.uid() = user_id or public.is_staff());

/** The status that applies now: an expired limit or suspension counts as active. */
create or replace function public.effective_status(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.status from public.account_status s
    where s.user_id = p_user and (s.until is null or s.until > now())
  ), 'active')
$$;
revoke all on function public.effective_status(uuid) from public, anon, authenticated;

/** May create posts, comments and messages. */
create or replace function public.can_post(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and public.effective_status(p_user) = 'active'
$$;
/** May like, repost, follow and request (a limited account still can). */
create or replace function public.can_interact(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and public.effective_status(p_user) in ('active', 'limited')
$$;
grant execute on function public.can_post(uuid) to anon, authenticated;
grant execute on function public.can_interact(uuid) to anon, authenticated;

create or replace function public.my_account_status() returns table (status text, until timestamptz, reason text)
language sql stable security definer set search_path = '' as $$
  select public.effective_status(auth.uid()),
         (select s.until from public.account_status s where s.user_id = auth.uid() and public.effective_status(auth.uid()) <> 'active'),
         coalesce((select s.reason from public.account_status s where s.user_id = auth.uid() and public.effective_status(auth.uid()) <> 'active'), '')
$$;
revoke all on function public.my_account_status() from public, anon;
grant execute on function public.my_account_status() to authenticated;

-- ------------------------------------------------------------------ blocking
-- Blocks live in public.profile_actions (by username, see 20261211000000_profile_actions.sql).
-- A block already hides the blocked person's posts, comments and messages from the blocker; here it
-- also stops the blocked person from messaging, following, liking or commenting on the blocker.

/** True when p_blocker has blocked the account p_user. */
create or replace function public.blocked_by(p_blocker uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_blocker is not null and p_user is not null and exists (
    select 1 from public.profile_actions a
    join public.public_profiles p on p.id = p_user and p.username = a.target_username
    where a.actor_id = p_blocker and a.action_kind = 'block'
  )
$$;
/** True when either person blocked the other. */
create or replace function public.blocked_between(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.blocked_by(p_a, p_b) or public.blocked_by(p_b, p_a)
$$;
revoke all on function public.blocked_by(uuid, uuid) from public, anon;
revoke all on function public.blocked_between(uuid, uuid) from public, anon;
grant execute on function public.blocked_by(uuid, uuid) to authenticated;
grant execute on function public.blocked_between(uuid, uuid) to authenticated;

-- ------------------------------------------------------------------ hidden content
alter table public.community_posts
  add column if not exists hidden_at timestamptz,
  add column if not exists hidden_by uuid references auth.users on delete set null,
  add column if not exists hidden_reason text not null default '';
alter table public.post_comments
  add column if not exists hidden_at timestamptz,
  add column if not exists hidden_by uuid references auth.users on delete set null,
  add column if not exists hidden_reason text not null default '';

-- The username stored with a post, comment or message is always the author's real one, so nobody can
-- post under another name or get around a block (blocks match by username).
create or replace function public.stamp_author_username() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
begin
  if tg_table_name = 'direct_messages' then
    select username into v_name from public.public_profiles where id = new.sender_id;
    if v_name is not null then new.sender_username := v_name; end if;
  elsif new.author_id is not null then
    select username into v_name from public.public_profiles where id = new.author_id;
    if v_name is not null then new.author_username := v_name; end if;
  end if;
  return new;
end $$;
drop trigger if exists community_posts_stamp_username on public.community_posts;
create trigger community_posts_stamp_username before insert or update of author_username on public.community_posts
  for each row execute function public.stamp_author_username();
drop trigger if exists post_comments_stamp_username on public.post_comments;
create trigger post_comments_stamp_username before insert or update of author_username on public.post_comments
  for each row execute function public.stamp_author_username();
drop trigger if exists direct_messages_stamp_username on public.direct_messages;
create trigger direct_messages_stamp_username before insert on public.direct_messages
  for each row execute function public.stamp_author_username();

/** A visible post the caller may like, comment on or repost. */
create or replace function public.can_engage_post(p_post uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.community_posts p
    where p.id = p_post and p.hidden_at is null and not public.blocked_between(auth.uid(), p.author_id)
  )
$$;
grant execute on function public.can_engage_post(uuid) to authenticated;

-- Posts and comments: hidden ones only for their author and staff. The block and restrict rules
-- from profile_actions stay as they were.
drop policy if exists "community posts readable by all" on public.community_posts;
create policy "community posts readable by all" on public.community_posts for select using (
  (hidden_at is null or auth.uid() = author_id or public.is_staff())
  and not exists (
    select 1 from public.profile_actions a
    where a.actor_id = auth.uid()
      and a.target_username = community_posts.author_username
      and a.action_kind = 'block'
  )
);
drop policy if exists "community posts insert own" on public.community_posts;
create policy "community posts insert own" on public.community_posts
  for insert with check (auth.uid() = author_id and public.can_post(auth.uid()) and hidden_at is null);
-- Authors may edit but not un-hide.
drop policy if exists "community posts update own" on public.community_posts;
create policy "community posts update own" on public.community_posts
  for update using (auth.uid() = author_id and hidden_at is null)
  with check (auth.uid() = author_id and hidden_at is null and public.can_post(auth.uid()));

drop policy if exists "post comments readable by all" on public.post_comments;
create policy "post comments readable by all" on public.post_comments for select using (
  (hidden_at is null or auth.uid() = author_id or public.is_staff())
  and not exists (
    select 1
    from public.profile_actions a
    join public.community_posts p on p.id = post_comments.post_id
    where a.actor_id = auth.uid()
      and a.target_username = post_comments.author_username
      and (a.action_kind = 'block' or (a.action_kind = 'restrict' and p.author_id = auth.uid()))
  )
);
drop policy if exists "post comments insert own" on public.post_comments;
create policy "post comments insert own" on public.post_comments
  for insert with check (
    auth.uid() = author_id and public.can_post(auth.uid()) and hidden_at is null and public.can_engage_post(post_id)
  );

drop policy if exists "post likes insert own" on public.post_likes;
create policy "post likes insert own" on public.post_likes
  for insert with check (auth.uid() = user_id and public.can_interact(auth.uid()) and public.can_engage_post(post_id));
drop policy if exists "post reposts insert own" on public.post_reposts;
create policy "post reposts insert own" on public.post_reposts
  for insert with check (auth.uid() = user_id and public.can_interact(auth.uid()) and public.can_engage_post(post_id));
drop policy if exists "comment likes insert own" on public.comment_likes;
create policy "comment likes insert own" on public.comment_likes
  for insert with check (auth.uid() = user_id and public.can_interact(auth.uid()));

drop policy if exists "dm insert own" on public.direct_messages;
create policy "dm insert own" on public.direct_messages
  for insert with check (
    auth.uid() = sender_id
    and (recipient_id is null or recipient_id <> sender_id)
    and public.can_post(auth.uid())
    and not public.blocked_between(sender_id, recipient_id)
    and not exists (
      select 1 from public.profile_actions a
      where a.actor_id = auth.uid()
        and a.target_username = direct_messages.recipient_username
        and a.action_kind = 'block'
    )
  );

drop policy if exists "follow self insert" on public.user_follows;
create policy "follow self insert" on public.user_follows
  for insert with check (
    auth.uid() = follower_id
    and public.can_interact(auth.uid())
    and not public.blocked_between(follower_id, following_id)
    and not exists (select 1 from public.public_profiles p where p.id = following_id and p.is_private)
  );
drop policy if exists "request a private account" on public.follow_requests;
create policy "request a private account" on public.follow_requests
  for insert with check (
    auth.uid() = requester_id
    and public.can_interact(auth.uid())
    and not public.blocked_between(requester_id, target_id)
    and exists (select 1 from public.public_profiles p where p.id = target_id and p.is_private)
    and not exists (select 1 from public.user_follows f where f.follower_id = requester_id and f.following_id = target_id)
  );

-- Moderation notices reach people as notifications with no actor.
alter table public.user_notifications drop constraint if exists user_notifications_kind_check;
alter table public.user_notifications add constraint user_notifications_kind_check check (kind in (
  'follow_request', 'follow_accepted',
  'post_like', 'post_comment', 'post_repost', 'post_mention', 'post_share',
  'moderation'
));
drop policy if exists "notifications insert as actor" on public.user_notifications;
create policy "notifications insert as actor" on public.user_notifications
  for insert with check (
    auth.uid() = actor_id and actor_id <> recipient_id and kind <> 'moderation'
    and public.can_interact(auth.uid())
    and not public.blocked_between(actor_id, recipient_id)
  );

-- ------------------------------------------------------------------ reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users on delete set null,
  target_type text not null check (target_type in ('post', 'comment', 'user', 'dm')),
  target_id uuid not null,
  target_user_id uuid references auth.users on delete set null,
  target_username text not null default '',
  reason text not null check (reason in ('spam', 'harassment', 'hate', 'sexual', 'violence', 'scam', 'impersonation', 'inappropriate', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  snapshot jsonb not null default '{}'::jsonb,   -- the content as it was when reported
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  resolved_by uuid references auth.users on delete set null,
  resolved_at timestamptz,
  resolution text not null default '',
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
create index if not exists reports_open_idx on public.reports (status, created_at desc);
create index if not exists reports_target_idx on public.reports (target_type, target_id);
create index if not exists reports_target_user_idx on public.reports (target_user_id);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;
drop policy if exists "reports staff read" on public.reports;
create policy "reports staff read" on public.reports for select using (public.is_staff());

-- Reports at which an item is hidden until a moderator looks at it.
create or replace function public.auto_hide_threshold() returns int language sql immutable as $$ select 3 $$;

/** Files a report. Returns 'ok', or 'duplicate' when this person already reported it. */
create or replace function public.submit_report(p_type text, p_id uuid, p_reason text, p_details text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_user uuid;
  v_username text := '';
  v_snapshot jsonb;
  v_post record;
  v_comment record;
  v_profile record;
  v_dm record;
  v_open int;
begin
  if v_me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  if (select count(*) from public.reports where reporter_id = v_me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'report_limit' using errcode = 'P0001';
  end if;

  if p_type = 'post' then
    select id, author_id, author_username, content, image_url, created_at into v_post
    from public.community_posts where id = p_id;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    v_user := v_post.author_id; v_username := v_post.author_username;
    v_snapshot := jsonb_build_object('content', v_post.content, 'image_url', v_post.image_url,
      'author_username', v_post.author_username, 'created_at', v_post.created_at);
  elsif p_type = 'comment' then
    select id, post_id, author_id, author_username, content, created_at into v_comment
    from public.post_comments where id = p_id;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    v_user := v_comment.author_id; v_username := v_comment.author_username;
    v_snapshot := jsonb_build_object('content', v_comment.content, 'post_id', v_comment.post_id,
      'author_username', v_comment.author_username, 'created_at', v_comment.created_at);
  elsif p_type = 'user' then
    select id, username, full_name, bio, avatar_url into v_profile from public.public_profiles where id = p_id;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    v_user := v_profile.id; v_username := v_profile.username;
    v_snapshot := jsonb_build_object('username', v_profile.username, 'full_name', v_profile.full_name,
      'bio', v_profile.bio, 'avatar_url', v_profile.avatar_url);
  elsif p_type = 'dm' then
    -- Only a message you received; the last few messages of the chat go along for context.
    select id, sender_id, sender_username, recipient_id, content, shared_post_id, created_at into v_dm
    from public.direct_messages where id = p_id and recipient_id = v_me;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    v_user := v_dm.sender_id; v_username := v_dm.sender_username;
    v_snapshot := jsonb_build_object('content', v_dm.content, 'shared_post_id', v_dm.shared_post_id,
      'author_username', v_dm.sender_username, 'created_at', v_dm.created_at,
      'context', coalesce((
        select jsonb_agg(jsonb_build_object('from', m.sender_username, 'content', m.content, 'at', m.created_at) order by m.created_at)
        from (
          select sender_username, content, created_at from public.direct_messages
          where ((sender_id = v_dm.sender_id and recipient_id = v_me) or (sender_id = v_me and recipient_id = v_dm.sender_id))
            and created_at <= v_dm.created_at
          order by created_at desc limit 10
        ) m
      ), '[]'::jsonb));
  else
    raise exception 'bad_type' using errcode = '22023';
  end if;

  if v_user = v_me then raise exception 'own_content' using errcode = 'P0001'; end if;

  insert into public.reports (reporter_id, target_type, target_id, target_user_id, target_username, reason, details, snapshot)
  values (v_me, p_type, p_id, v_user, coalesce(v_username, ''), p_reason, left(btrim(coalesce(p_details, '')), 500), v_snapshot)
  on conflict (reporter_id, target_type, target_id) do nothing;
  if not found then return 'duplicate'; end if;

  if p_type in ('post', 'comment') then
    select count(distinct reporter_id) into v_open from public.reports
    where target_type = p_type and target_id = p_id and status = 'open';
    if v_open >= public.auto_hide_threshold() then
      if p_type = 'post' then
        update public.community_posts set hidden_at = now(), hidden_reason = 'auto:reports' where id = p_id and hidden_at is null;
      else
        update public.post_comments set hidden_at = now(), hidden_reason = 'auto:reports' where id = p_id and hidden_at is null;
      end if;
      if found then
        perform public.log_action(null, 'auto_hide', p_type, p_id::text, v_user, 'reports', jsonb_build_object('reports', v_open));
      end if;
    end if;
  end if;
  return 'ok';
end $$;
revoke all on function public.submit_report(text, uuid, text, text) from public, anon;
grant execute on function public.submit_report(text, uuid, text, text) to authenticated;

-- ------------------------------------------------------------------ staff actions
create or replace function public.mod_content_owner(p_type text, p_id uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_type = 'post' then return (select author_id from public.community_posts where id = p_id); end if;
  if p_type = 'comment' then return (select author_id from public.post_comments where id = p_id); end if;
  raise exception 'bad_type' using errcode = '22023';
end $$;
revoke all on function public.mod_content_owner(text, uuid) from public, anon, authenticated;

/** Hides or shows a post or comment. */
create or replace function public.mod_set_hidden(p_type text, p_id uuid, p_hidden boolean, p_reason text default '')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.require_staff();
  v_owner uuid := public.mod_content_owner(p_type, p_id);
begin
  if p_type = 'post' then
    update public.community_posts
    set hidden_at = case when p_hidden then now() end, hidden_by = case when p_hidden then v_me end,
        hidden_reason = case when p_hidden then coalesce(p_reason, '') else '' end
    where id = p_id;
  else
    update public.post_comments
    set hidden_at = case when p_hidden then now() end, hidden_by = case when p_hidden then v_me end,
        hidden_reason = case when p_hidden then coalesce(p_reason, '') else '' end
    where id = p_id;
  end if;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  perform public.log_action(v_me, case when p_hidden then 'hide' else 'unhide' end, p_type, p_id::text, v_owner, p_reason);
end $$;

/** Deletes a post or comment for good (admins). The text is kept in the audit log. */
create or replace function public.mod_delete_content(p_type text, p_id uuid, p_reason text default '')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.require_staff(true);
  v_owner uuid := public.mod_content_owner(p_type, p_id);
  v_content text;
begin
  if p_type = 'post' then
    delete from public.community_posts where id = p_id returning content into v_content;
  else
    delete from public.post_comments where id = p_id returning content into v_content;
  end if;
  if v_content is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  perform public.log_action(v_me, 'delete', p_type, p_id::text, v_owner, p_reason, jsonb_build_object('content', v_content));
end $$;

/** Closes every open report about one item. */
create or replace function public.mod_resolve_target(p_type text, p_id uuid, p_status text, p_note text default '')
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.require_staff();
  v_count int;
  v_user uuid;
begin
  if p_status not in ('actioned', 'dismissed') then raise exception 'bad_status' using errcode = '22023'; end if;
  update public.reports
  set status = p_status, resolved_by = v_me, resolved_at = now(), resolution = coalesce(p_note, '')
  where target_type = p_type and target_id = p_id and status = 'open';
  get diagnostics v_count = row_count;
  select target_user_id into v_user from public.reports where target_type = p_type and target_id = p_id limit 1;
  -- A dismissed report should not leave an auto-hidden item hidden.
  if p_status = 'dismissed' and p_type = 'post' then
    update public.community_posts set hidden_at = null, hidden_reason = '' where id = p_id and hidden_reason = 'auto:reports';
  elsif p_status = 'dismissed' and p_type = 'comment' then
    update public.post_comments set hidden_at = null, hidden_reason = '' where id = p_id and hidden_reason = 'auto:reports';
  end if;
  perform public.log_action(v_me, 'resolve_' || p_status, p_type, p_id::text, v_user, p_note, jsonb_build_object('reports', v_count));
  return v_count;
end $$;

/** Sends the person a moderation notice and counts it as a strike. */
create or replace function public.mod_warn(p_user uuid, p_message text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.require_staff();
begin
  if char_length(btrim(coalesce(p_message, ''))) = 0 then raise exception 'empty_message' using errcode = '22023'; end if;
  insert into public.user_notifications (recipient_id, actor_id, actor_username, actor_name, kind, preview)
  values (p_user, null, 'zeroshock', 'ZeroShock', 'moderation', left(p_message, 300));
  perform public.log_action(v_me, 'warn', 'user', p_user::text, p_user, p_message);
end $$;

/** Sets active, limited or suspended (bans go through the admin edge function). */
create or replace function public.mod_set_status(p_user uuid, p_status text, p_until timestamptz, p_reason text default '')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.require_staff();
begin
  if p_status not in ('active', 'limited', 'suspended') then raise exception 'bad_status' using errcode = '22023'; end if;
  if p_user = v_me then raise exception 'not_allowed' using errcode = '42501'; end if;
  if public.staff_role(p_user) is not null and public.staff_role(v_me) <> 'admin' then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if (select status from public.account_status where user_id = p_user) = 'banned' then
    raise exception 'is_banned' using errcode = 'P0001';
  end if;
  insert into public.account_status (user_id, status, until, reason, updated_by, updated_at)
  values (p_user, p_status, case when p_status = 'active' then null else p_until end, coalesce(p_reason, ''), v_me, now())
  on conflict (user_id) do update
  set status = excluded.status, until = excluded.until, reason = excluded.reason,
      updated_by = excluded.updated_by, updated_at = excluded.updated_at;
  perform public.log_action(v_me, 'status_' || p_status, 'user', p_user::text, p_user, p_reason,
    jsonb_build_object('until', p_until));
  if p_status <> 'active' then
    insert into public.user_notifications (recipient_id, actor_id, actor_username, actor_name, kind, preview)
    values (p_user, null, 'zeroshock', 'ZeroShock', 'moderation', left(coalesce(p_reason, ''), 300));
  end if;
end $$;

/** Staff-only private note on a person. */
create or replace function public.mod_note(p_user uuid, p_note text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.require_staff();
begin
  if char_length(btrim(coalesce(p_note, ''))) = 0 then raise exception 'empty_message' using errcode = '22023'; end if;
  perform public.log_action(v_me, 'note', 'user', p_user::text, p_user, left(p_note, 2000));
end $$;

/** Replaces an offensive username with a generated one; the person can pick a new one. */
create or replace function public.mod_reset_username(p_user uuid, p_reason text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.require_staff();
  v_old text;
  v_new text;
begin
  select username into v_old from public.public_profiles where id = p_user;
  if v_old is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  v_new := 'user_' || left(replace(p_user::text, '-', ''), 10);
  -- Not chosen first, so the change limit does not count this.
  update public.public_profiles set username_chosen = false where id = p_user;
  update public.public_profiles set username = v_new where id = p_user;
  update public.community_posts set author_username = v_new where author_id = p_user;
  update public.post_comments set author_username = v_new where author_id = p_user;
  perform public.log_action(v_me, 'reset_username', 'user', p_user::text, p_user, p_reason,
    jsonb_build_object('old', v_old, 'new', v_new));
  return v_new;
end $$;

/** Called by the admin edge function (service role) after it bans or unbans the sign-in. */
create or replace function public.mod_apply_ban(p_actor uuid, p_user uuid, p_banned boolean, p_reason text default '')
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_banned then
    insert into public.account_status (user_id, status, until, reason, updated_by, updated_at)
    values (p_user, 'banned', null, coalesce(p_reason, ''), p_actor, now())
    on conflict (user_id) do update
    set status = 'banned', until = null, reason = excluded.reason, updated_by = excluded.updated_by, updated_at = now();
    update public.community_posts set hidden_at = now(), hidden_by = p_actor, hidden_reason = 'banned'
    where author_id = p_user and hidden_at is null;
    update public.post_comments set hidden_at = now(), hidden_by = p_actor, hidden_reason = 'banned'
    where author_id = p_user and hidden_at is null;
  else
    update public.account_status set status = 'active', until = null, reason = coalesce(p_reason, ''),
      updated_by = p_actor, updated_at = now()
    where user_id = p_user;
    update public.community_posts set hidden_at = null, hidden_by = null, hidden_reason = ''
    where author_id = p_user and hidden_reason = 'banned';
    update public.post_comments set hidden_at = null, hidden_by = null, hidden_reason = ''
    where author_id = p_user and hidden_reason = 'banned';
  end if;
  perform public.log_action(p_actor, case when p_banned then 'ban' else 'unban' end, 'user', p_user::text, p_user, p_reason);
end $$;
revoke all on function public.mod_apply_ban(uuid, uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.mod_apply_ban(uuid, uuid, boolean, text) to service_role;

revoke all on function public.mod_set_hidden(text, uuid, boolean, text) from public, anon;
revoke all on function public.mod_delete_content(text, uuid, text) from public, anon;
revoke all on function public.mod_resolve_target(text, uuid, text, text) from public, anon;
revoke all on function public.mod_warn(uuid, text) from public, anon;
revoke all on function public.mod_set_status(uuid, text, timestamptz, text) from public, anon;
revoke all on function public.mod_note(uuid, text) from public, anon;
revoke all on function public.mod_reset_username(uuid, text) from public, anon;
grant execute on function public.mod_set_hidden(text, uuid, boolean, text) to authenticated;
grant execute on function public.mod_delete_content(text, uuid, text) to authenticated;
grant execute on function public.mod_resolve_target(text, uuid, text, text) to authenticated;
grant execute on function public.mod_warn(uuid, text) to authenticated;
grant execute on function public.mod_set_status(uuid, text, timestamptz, text) to authenticated;
grant execute on function public.mod_note(uuid, text) to authenticated;
grant execute on function public.mod_reset_username(uuid, text) to authenticated;

-- ------------------------------------------------------------------ staff reads
/** Reports grouped by the item they are about, busiest first. */
create or replace function public.mod_queue(p_status text default 'open', p_limit int default 50, p_offset int default 0)
returns table (
  target_type text, target_id uuid, target_user_id uuid, target_username text,
  report_count int, reasons text[], details text[], first_reported timestamptz, last_reported timestamptz,
  snapshot jsonb, is_hidden boolean, still_exists boolean, author_strikes int, author_status text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff();
  return query
  with g as (
    select r.target_type, r.target_id,
           (array_agg(r.target_user_id order by r.created_at desc))[1] as target_user_id,
           (array_agg(r.target_username order by r.created_at desc))[1] as target_username,
           count(*)::int as report_count,
           array_agg(distinct r.reason) as reasons,
           array_remove(array_agg(nullif(r.details, '') order by r.created_at desc), null) as details,
           min(r.created_at) as first_reported, max(r.created_at) as last_reported,
           (array_agg(r.snapshot order by r.created_at desc))[1] as snapshot
    from public.reports r
    where r.status = p_status
    group by r.target_type, r.target_id
  )
  select g.target_type, g.target_id, g.target_user_id, g.target_username, g.report_count, g.reasons, g.details,
         g.first_reported, g.last_reported, g.snapshot,
         case g.target_type
           when 'post' then exists (select 1 from public.community_posts p where p.id = g.target_id and p.hidden_at is not null)
           when 'comment' then exists (select 1 from public.post_comments c where c.id = g.target_id and c.hidden_at is not null)
           else false end,
         case g.target_type
           when 'post' then exists (select 1 from public.community_posts p where p.id = g.target_id)
           when 'comment' then exists (select 1 from public.post_comments c where c.id = g.target_id)
           when 'user' then exists (select 1 from public.public_profiles u where u.id = g.target_id)
           else exists (select 1 from public.direct_messages m where m.id = g.target_id) end,
         (select count(*)::int from public.admin_audit_log a
          where a.target_user_id = g.target_user_id
            and a.action in ('warn', 'status_limited', 'status_suspended', 'ban', 'hide', 'delete')),
         public.effective_status(g.target_user_id)
  from g
  order by g.report_count desc, g.last_reported desc
  limit least(p_limit, 200) offset greatest(p_offset, 0);
end $$;

/** People, for the Users screen. p_filter: all, limited, suspended, banned, reported, staff. */
create or replace function public.mod_users(p_search text default '', p_filter text default 'all', p_limit int default 50, p_offset int default 0)
returns table (
  id uuid, username text, full_name text, avatar_url text, email text, created_at timestamptz,
  last_sign_in_at timestamptz, status text, status_until timestamptz, staff_role text,
  posts int, comments int, reports_against int, strikes int
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_q text := lower(btrim(coalesce(p_search, '')));
begin
  perform public.require_staff();
  return query
  select u.id, p.username, p.full_name, p.avatar_url, u.email::text, u.created_at, u.last_sign_in_at,
         public.effective_status(u.id), s.until, sm.role,
         (select count(*)::int from public.community_posts cp where cp.author_id = u.id),
         (select count(*)::int from public.post_comments pc where pc.author_id = u.id),
         (select count(*)::int from public.reports r where r.target_user_id = u.id),
         (select count(*)::int from public.admin_audit_log a where a.target_user_id = u.id
            and a.action in ('warn', 'status_limited', 'status_suspended', 'ban', 'hide', 'delete'))
  from auth.users u
  left join public.public_profiles p on p.id = u.id
  left join public.account_status s on s.user_id = u.id
  left join public.staff_members sm on sm.user_id = u.id
  where (v_q = '' or lower(coalesce(p.username, '')) like '%' || v_q || '%'
         or lower(coalesce(p.full_name, '')) like '%' || v_q || '%'
         or lower(coalesce(u.email::text, '')) like '%' || v_q || '%'
         or u.id::text = v_q)
    and case p_filter
          when 'limited' then public.effective_status(u.id) = 'limited'
          when 'suspended' then public.effective_status(u.id) = 'suspended'
          when 'banned' then public.effective_status(u.id) = 'banned'
          when 'reported' then exists (select 1 from public.reports r where r.target_user_id = u.id and r.status = 'open')
          when 'staff' then sm.role is not null
          else true end
  order by u.created_at desc
  limit least(p_limit, 200) offset greatest(p_offset, 0);
end $$;

/** Headline numbers for the admin panel. */
create or replace function public.mod_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff();
  return jsonb_build_object(
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'open_items', (select count(distinct (target_type, target_id)) from public.reports where status = 'open'),
    'hidden_items', (select count(*) from public.community_posts where hidden_at is not null)
                    + (select count(*) from public.post_comments where hidden_at is not null),
    'users', (select count(*) from auth.users),
    'signups_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'limited', (select count(*) from public.account_status where status = 'limited' and (until is null or until > now())),
    'suspended', (select count(*) from public.account_status where status = 'suspended' and (until is null or until > now())),
    'banned', (select count(*) from public.account_status where status = 'banned')
  );
end $$;

revoke all on function public.mod_queue(text, int, int) from public, anon;
revoke all on function public.mod_users(text, text, int, int) from public, anon;
revoke all on function public.mod_stats() from public, anon;
grant execute on function public.mod_queue(text, int, int) to authenticated;
grant execute on function public.mod_users(text, text, int, int) to authenticated;
grant execute on function public.mod_stats() to authenticated;

-- ------------------------------------------------------------------ profile reports
-- Profile reports from the app (profile_reports, by username) join the same queue. Seeded community
-- profiles have no account, so reports about them stay only in profile_reports.
create or replace function public.forward_profile_report() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_profile record;
begin
  select id, username, full_name, bio, avatar_url into v_profile from public.public_profiles where username = new.target_username;
  if found then
    insert into public.reports (reporter_id, target_type, target_id, target_user_id, target_username, reason, snapshot, created_at)
    values (new.reporter_id, 'user', v_profile.id, v_profile.id, v_profile.username, new.reason,
      jsonb_build_object('username', v_profile.username, 'full_name', v_profile.full_name,
        'bio', v_profile.bio, 'avatar_url', v_profile.avatar_url),
      new.created_at)
    on conflict (reporter_id, target_type, target_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists profile_reports_forward on public.profile_reports;
create trigger profile_reports_forward after insert on public.profile_reports
  for each row execute function public.forward_profile_report();

-- Reports sent before this migration.
insert into public.reports (reporter_id, target_type, target_id, target_user_id, target_username, reason, snapshot, created_at)
select r.reporter_id, 'user', p.id, p.id, p.username, r.reason,
       jsonb_build_object('username', p.username, 'full_name', p.full_name, 'bio', p.bio, 'avatar_url', p.avatar_url),
       r.created_at
from public.profile_reports r
join public.public_profiles p on p.username = r.target_username
where r.reporter_id <> p.id
on conflict (reporter_id, target_type, target_id) do nothing;
