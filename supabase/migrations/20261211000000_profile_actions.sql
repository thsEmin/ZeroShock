-- ZeroShock — per-account profile actions and community safety controls.

create table if not exists public.profile_actions (
  actor_id uuid not null references auth.users on delete cascade,
  target_username text not null check (target_username ~ '^[a-z0-9._]{1,30}$'),
  action_kind text not null check (action_kind in ('block', 'restrict')),
  created_at timestamptz not null default now(),
  primary key (actor_id, target_username, action_kind)
);

create index if not exists profile_actions_target_idx
  on public.profile_actions (target_username, action_kind);

alter table public.profile_actions enable row level security;
grant select, insert, delete on public.profile_actions to authenticated;

drop policy if exists "profile actions visible to owner" on public.profile_actions;
create policy "profile actions visible to owner" on public.profile_actions
  for select using (auth.uid() = actor_id);

drop policy if exists "profile actions insert own" on public.profile_actions;
create policy "profile actions insert own" on public.profile_actions
  for insert with check (auth.uid() = actor_id and target_username <> (
    select p.username from public.public_profiles p where p.id = auth.uid()
  ));

drop policy if exists "profile actions delete own" on public.profile_actions;
create policy "profile actions delete own" on public.profile_actions
  for delete using (auth.uid() = actor_id);

create table if not exists public.profile_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users on delete cascade,
  target_username text not null check (target_username ~ '^[a-z0-9._]{1,30}$'),
  reason text not null check (reason in ('spam', 'harassment', 'impersonation', 'inappropriate', 'other')),
  created_at timestamptz not null default now()
);

create index if not exists profile_reports_created_idx on public.profile_reports (created_at desc);
alter table public.profile_reports enable row level security;
grant insert on public.profile_reports to authenticated;

drop policy if exists "profile reports insert own" on public.profile_reports;
create policy "profile reports insert own" on public.profile_reports
  for insert with check (auth.uid() = reporter_id and target_username <> (
    select p.username from public.public_profiles p where p.id = auth.uid()
  ));

-- A block hides the target's posts and comments from the person who blocked them.
drop policy if exists "community posts readable by all" on public.community_posts;
create policy "community posts readable by all" on public.community_posts
  for select using (
    not exists (
      select 1 from public.profile_actions a
      where a.actor_id = auth.uid()
        and a.target_username = community_posts.author_username
        and a.action_kind = 'block'
    )
  );

drop policy if exists "post comments readable by all" on public.post_comments;
create policy "post comments readable by all" on public.post_comments
  for select using (
    not exists (
      select 1
      from public.profile_actions a
      join public.community_posts p on p.id = post_comments.post_id
      where a.actor_id = auth.uid()
        and a.target_username = post_comments.author_username
        and (
          a.action_kind = 'block'
          or (a.action_kind = 'restrict' and p.author_id = auth.uid())
        )
    )
  );

-- Blocked or restricted incoming conversations are hidden from the recipient; blocks also prevent
-- sending new messages in either direction.
drop policy if exists "dm read own" on public.direct_messages;
create policy "dm read own" on public.direct_messages
  for select using (
    auth.uid() in (sender_id, recipient_id)
    and not (
      auth.uid() = recipient_id
      and exists (
        select 1 from public.profile_actions a
        where a.actor_id = auth.uid()
          and a.target_username = direct_messages.sender_username
          and a.action_kind in ('block', 'restrict')
      )
    )
  );

drop policy if exists "dm insert own" on public.direct_messages;
create policy "dm insert own" on public.direct_messages
  for insert with check (
    auth.uid() = sender_id
    and (recipient_id is null or recipient_id <> sender_id)
    and not exists (
      select 1 from public.profile_actions a
      where a.actor_id = auth.uid()
        and a.target_username = direct_messages.recipient_username
        and a.action_kind = 'block'
    )
  );
