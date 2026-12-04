-- ZeroShock — Comment likes, threaded replies, and post-owner comment moderation.

alter table if exists public.post_comments
  add column if not exists parent_comment_id uuid references public.post_comments(id) on delete cascade;

drop policy if exists "post comments delete own" on public.post_comments;
drop policy if exists "post comments delete own or post owner" on public.post_comments;
create policy "post comments delete own or post owner" on public.post_comments
  for delete using (
    auth.uid() = author_id
    or exists (
      select 1 from public.community_posts p
      where p.id = post_id and p.author_id = auth.uid()
    )
  );

create table if not exists public.comment_likes (
  comment_id uuid not null references public.post_comments(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.comment_likes enable row level security;
grant select on public.comment_likes to anon, authenticated;
grant insert, delete on public.comment_likes to authenticated;

drop policy if exists "comment likes readable by all" on public.comment_likes;
create policy "comment likes readable by all" on public.comment_likes for select using (true);

drop policy if exists "comment likes insert own" on public.comment_likes;
create policy "comment likes insert own" on public.comment_likes
  for insert with check (auth.uid() = user_id);

drop policy if exists "comment likes delete own" on public.comment_likes;
create policy "comment likes delete own" on public.comment_likes
  for delete using (auth.uid() = user_id);
