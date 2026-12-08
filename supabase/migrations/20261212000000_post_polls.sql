-- ZeroShock — Community poll posts: stored choices on a post and one vote per account.
--
-- A post becomes a poll when `poll_options` holds two or more choices. Each choice is
-- `{ "id": "o1", "text": "..." }`. Votes live in `post_poll_votes`, one row per account.

alter table if exists public.community_posts
  add column if not exists poll_options jsonb;

-- ------------------------------------------------------------------ poll votes
create table if not exists public.post_poll_votes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  option_id text not null,
  user_id uuid not null references auth.users on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_poll_votes_post_idx on public.post_poll_votes (post_id);

alter table public.post_poll_votes enable row level security;
grant select on public.post_poll_votes to anon, authenticated;
grant insert, update, delete on public.post_poll_votes to authenticated;

drop policy if exists "post poll votes readable by all" on public.post_poll_votes;
create policy "post poll votes readable by all" on public.post_poll_votes
  for select using (true);

drop policy if exists "post poll votes insert own" on public.post_poll_votes;
create policy "post poll votes insert own" on public.post_poll_votes
  for insert with check (auth.uid() = user_id);

drop policy if exists "post poll votes update own" on public.post_poll_votes;
create policy "post poll votes update own" on public.post_poll_votes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "post poll votes delete own" on public.post_poll_votes;
create policy "post poll votes delete own" on public.post_poll_votes
  for delete using (auth.uid() = user_id);
