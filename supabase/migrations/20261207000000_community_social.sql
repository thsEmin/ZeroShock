-- ZeroShock — Community LinkedIn-style feed (posts, likes, comments, reposts, saves),
-- in-app direct messages, post/follow notifications, and private community accounts.

-- Mark a subset of seeded community accounts as private so private-request flows work out of the box.
alter table if exists public.community_profiles
  add column if not exists is_private boolean not null default false;

update public.community_profiles
set is_private = true
where username in (
  'narmin.art', 'murad_routes', 'nergiz.bedelo', 'ayten.babaye', 'resad.sadiqo',
  'sebine.fereco', 'zehra.sahbaz', 'nicat.mirzey', 'ulviyye.mecido', 'togrul.haciye'
);

-- ------------------------------------------------------------------ posts
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users on delete cascade,
  author_username text not null,
  author_name text not null,
  author_is_private boolean not null default false,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  image_url text,
  hashtags text[] not null default '{}',
  mentions text[] not null default '{}',
  interests text[] not null default '{}',
  repost_of_id uuid references public.community_posts(id) on delete set null,
  initial_likes int not null default 0 check (initial_likes >= 0),
  initial_reposts int not null default 0 check (initial_reposts >= 0),
  created_at timestamptz not null default now()
);

create index if not exists community_posts_created_idx on public.community_posts (created_at desc);
create index if not exists community_posts_hashtags_idx on public.community_posts using gin (hashtags);
create index if not exists community_posts_author_idx on public.community_posts (author_username);

alter table public.community_posts enable row level security;
grant select on public.community_posts to anon, authenticated;
grant insert, update, delete on public.community_posts to authenticated;

drop policy if exists "community posts readable by all" on public.community_posts;
create policy "community posts readable by all" on public.community_posts
  for select using (true);

drop policy if exists "community posts insert own" on public.community_posts;
create policy "community posts insert own" on public.community_posts
  for insert with check (auth.uid() = author_id);

drop policy if exists "community posts update own" on public.community_posts;
create policy "community posts update own" on public.community_posts
  for update using (auth.uid() = author_id) with check (auth.uid() = author_id);

drop policy if exists "community posts delete own" on public.community_posts;
create policy "community posts delete own" on public.community_posts
  for delete using (auth.uid() = author_id);

-- ------------------------------------------------------------------ likes
create table if not exists public.post_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_likes_post_idx on public.post_likes (post_id);

alter table public.post_likes enable row level security;
grant select on public.post_likes to anon, authenticated;
grant insert, delete on public.post_likes to authenticated;

drop policy if exists "post likes readable by all" on public.post_likes;
create policy "post likes readable by all" on public.post_likes for select using (true);

drop policy if exists "post likes insert own" on public.post_likes;
create policy "post likes insert own" on public.post_likes
  for insert with check (auth.uid() = user_id);

drop policy if exists "post likes delete own" on public.post_likes;
create policy "post likes delete own" on public.post_likes
  for delete using (auth.uid() = user_id);

-- ------------------------------------------------------------------ comments
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references auth.users on delete cascade,
  author_username text not null,
  author_name text not null,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  mentions text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists post_comments_post_idx on public.post_comments (post_id, created_at asc);

alter table public.post_comments enable row level security;
grant select on public.post_comments to anon, authenticated;
grant insert, delete on public.post_comments to authenticated;

drop policy if exists "post comments readable by all" on public.post_comments;
create policy "post comments readable by all" on public.post_comments for select using (true);

drop policy if exists "post comments insert own" on public.post_comments;
create policy "post comments insert own" on public.post_comments
  for insert with check (auth.uid() = author_id);

drop policy if exists "post comments delete own" on public.post_comments;
create policy "post comments delete own" on public.post_comments
  for delete using (auth.uid() = author_id);

-- ------------------------------------------------------------------ reposts
create table if not exists public.post_reposts (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_reposts_post_idx on public.post_reposts (post_id);

alter table public.post_reposts enable row level security;
grant select on public.post_reposts to anon, authenticated;
grant insert, delete on public.post_reposts to authenticated;

drop policy if exists "post reposts readable by all" on public.post_reposts;
create policy "post reposts readable by all" on public.post_reposts for select using (true);

drop policy if exists "post reposts insert own" on public.post_reposts;
create policy "post reposts insert own" on public.post_reposts
  for insert with check (auth.uid() = user_id);

drop policy if exists "post reposts delete own" on public.post_reposts;
create policy "post reposts delete own" on public.post_reposts
  for delete using (auth.uid() = user_id);

-- ------------------------------------------------------------------ saves
create table if not exists public.post_saves (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.post_saves enable row level security;
grant select, insert, delete on public.post_saves to authenticated;

drop policy if exists "post saves own" on public.post_saves;
create policy "post saves own" on public.post_saves
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ------------------------------------------------------------------ notifications
create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users on delete cascade,
  actor_id uuid references auth.users on delete cascade,
  actor_username text not null,
  actor_name text not null,
  kind text not null check (kind in (
    'follow_request', 'follow_accepted',
    'post_like', 'post_comment', 'post_repost', 'post_mention', 'post_share'
  )),
  post_id uuid references public.community_posts(id) on delete cascade,
  preview text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists user_notifications_recipient_idx
  on public.user_notifications (recipient_id, created_at desc);

alter table public.user_notifications enable row level security;
grant select, insert, update, delete on public.user_notifications to authenticated;

drop policy if exists "notifications read own" on public.user_notifications;
create policy "notifications read own" on public.user_notifications
  for select using (auth.uid() = recipient_id);

drop policy if exists "notifications update own" on public.user_notifications;
create policy "notifications update own" on public.user_notifications
  for update using (auth.uid() = recipient_id) with check (auth.uid() = recipient_id);

drop policy if exists "notifications delete own" on public.user_notifications;
create policy "notifications delete own" on public.user_notifications
  for delete using (auth.uid() = recipient_id);

drop policy if exists "notifications insert as actor" on public.user_notifications;
create policy "notifications insert as actor" on public.user_notifications
  for insert with check (auth.uid() = actor_id and actor_id <> recipient_id);

-- Server triggers to notify on follow requests, acceptances, likes, comments, and reposts.
create or replace function public.notify_on_follow_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_actor record;
begin
  select username, full_name into v_actor from public.public_profiles where id = new.requester_id;
  insert into public.user_notifications (
    recipient_id, actor_id, actor_username, actor_name, kind, preview
  ) values (
    new.target_id,
    new.requester_id,
    coalesce(v_actor.username, 'traveler'),
    coalesce(nullif(v_actor.full_name, ''), coalesce(v_actor.username, 'Səyyah')),
    'follow_request',
    ''
  );
  return new;
end $$;

drop trigger if exists follow_requests_notify on public.follow_requests;
create trigger follow_requests_notify
  after insert on public.follow_requests
  for each row execute function public.notify_on_follow_request();

create or replace function public.notify_on_follow_request_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.user_notifications
  where recipient_id = old.target_id
    and actor_id = old.requester_id
    and kind = 'follow_request';
  return old;
end $$;

drop trigger if exists follow_requests_unnotify on public.follow_requests;
create trigger follow_requests_unnotify
  after delete on public.follow_requests
  for each row execute function public.notify_on_follow_request_delete();

create or replace function public.accept_follow_request(p_requester uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_target record;
begin
  delete from public.follow_requests where requester_id = p_requester and target_id = auth.uid();
  if not found then
    raise exception 'no such follow request' using errcode = 'P0002';
  end if;
  insert into public.user_follows (follower_id, following_id)
  values (p_requester, auth.uid())
  on conflict do nothing;

  select username, full_name into v_target from public.public_profiles where id = auth.uid();
  insert into public.user_notifications (
    recipient_id, actor_id, actor_username, actor_name, kind, preview
  ) values (
    p_requester,
    auth.uid(),
    coalesce(v_target.username, 'traveler'),
    coalesce(nullif(v_target.full_name, ''), coalesce(v_target.username, 'Səyyah')),
    'follow_accepted',
    ''
  );
end $$;
revoke all on function public.accept_follow_request(uuid) from public, anon;
grant execute on function public.accept_follow_request(uuid) to authenticated;

create or replace function public.notify_on_post_interaction() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_post record;
  v_actor record;
  v_kind text;
  v_actor_id uuid;
  v_preview text := '';
begin
  select id, author_id, content into v_post from public.community_posts where id = new.post_id;
  if v_post.author_id is null then
    return new;
  end if;

  if tg_table_name = 'post_likes' then
    v_kind := 'post_like';
    v_actor_id := new.user_id;
    v_preview := left(v_post.content, 80);
  elsif tg_table_name = 'post_reposts' then
    v_kind := 'post_repost';
    v_actor_id := new.user_id;
    v_preview := left(v_post.content, 80);
  else
    v_kind := 'post_comment';
    v_actor_id := new.author_id;
    v_preview := left(new.content, 80);
  end if;

  if v_actor_id = v_post.author_id then
    return new;
  end if;

  select username, full_name into v_actor from public.public_profiles where id = v_actor_id;
  insert into public.user_notifications (
    recipient_id, actor_id, actor_username, actor_name, kind, post_id, preview
  ) values (
    v_post.author_id,
    v_actor_id,
    coalesce(v_actor.username, 'traveler'),
    coalesce(nullif(v_actor.full_name, ''), coalesce(v_actor.username, 'Səyyah')),
    v_kind,
    v_post.id,
    v_preview
  );
  return new;
end $$;

drop trigger if exists post_likes_notify on public.post_likes;
create trigger post_likes_notify after insert on public.post_likes
  for each row execute function public.notify_on_post_interaction();

drop trigger if exists post_comments_notify on public.post_comments;
create trigger post_comments_notify after insert on public.post_comments
  for each row execute function public.notify_on_post_interaction();

drop trigger if exists post_reposts_notify on public.post_reposts;
create trigger post_reposts_notify after insert on public.post_reposts
  for each row execute function public.notify_on_post_interaction();

-- ------------------------------------------------------------------ direct messages
create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users on delete cascade,
  sender_username text not null,
  recipient_id uuid references auth.users on delete set null,
  recipient_username text not null,
  content text not null default '' check (char_length(content) <= 2000),
  shared_post_id uuid references public.community_posts(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  check (char_length(btrim(content)) > 0 or shared_post_id is not null)
);

create index if not exists direct_messages_sender_idx on public.direct_messages (sender_id, created_at desc);
create index if not exists direct_messages_recipient_idx on public.direct_messages (recipient_id, created_at desc);

alter table public.direct_messages enable row level security;
grant select, insert, update on public.direct_messages to authenticated;

drop policy if exists "dm read own" on public.direct_messages;
create policy "dm read own" on public.direct_messages
  for select using (auth.uid() in (sender_id, recipient_id));

drop policy if exists "dm insert own" on public.direct_messages;
create policy "dm insert own" on public.direct_messages
  for insert with check (
    auth.uid() = sender_id
    and (recipient_id is null or recipient_id <> sender_id)
  );

drop policy if exists "dm mark read by recipient" on public.direct_messages;
create policy "dm mark read by recipient" on public.direct_messages
  for update using (auth.uid() = recipient_id) with check (auth.uid() = recipient_id);

-- ------------------------------------------------------------------ seeded Azerbaijani community posts
insert into public.community_posts (
  id, author_id, author_username, author_name, author_is_private,
  content, image_url, hashtags, mentions, interests, initial_likes, initial_reposts, created_at
) values
  (
    '00000000-0000-4000-8000-000000000101', null, 'aysel.travels', 'Aysel Həsənova', false,
    'Tokioda səhər 6:30-da Asakusa ətrafını gəzmək və yerli çayxanalarda səhər yeməyi tam fərqli hissdir — turist izdihamı olmadan həm foto çəkmək, həm də sakitliyi hiss etmək olur. @leyla.kyoto tövsiyənə görə təşəkkür! #yaponiya #tokio #marşrut #səyahət',
    null,
    ARRAY['yaponiya', 'tokio', 'marşrut', 'səyahət'], ARRAY['leyla.kyoto'], ARRAY['culture', 'routes'],
    24, 5, now() - interval '2 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000102', null, 'leyla.kyoto', 'Leyla Əliyeva', false,
    'Xaricdə ilk dəfə gedənlər üçün kiçik məsləhət: Yaponiyada ictimai nəqliyyatda telefonla danışmaq etiketə zidd sayılır və demək olar hamı səssiz rejimdə oturur. #yaponiya #mədəniyyət #etiket',
    null,
    ARRAY['yaponiya', 'mədəniyyət', 'etiket'], ARRAY[]::text[], ARRAY['culture'],
    31, 9, now() - interval '5 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000103', null, 'kenan.foodie', 'Kənan Bayramov', false,
    'İstanbulda Sirkeci tərəfdə səhər simit və çaydan sonra axşam @emin_nomad ilə Karaköy balıqçısına getdik. Büdcə dostu və çox dadlı idi! #istanbul #türkiyə #mətbəx #yemək',
    null,
    ARRAY['istanbul', 'türkiyə', 'mətbəx', 'yemək'], ARRAY['emin_nomad'], ARRAY['cuisine', 'local_cafes'],
    19, 3, now() - interval '9 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000104', null, 'narmin.art', 'Nərmin Məmmədova', true,
    'Parisdə Orsay muzeyi cümə axşamları saat 21:45-ə qədər açıq olur və axşam saatlarında növbə yarıya düşür. İncəsənət sevənlər qeyd etsin 🎨 #paris #fransa #muzey #incəsənət',
    null,
    ARRAY['paris', 'fransa', 'muzey', 'incəsənət'], ARRAY[]::text[], ARRAY['architecture', 'culture'],
    42, 11, now() - interval '14 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000105', null, 'murad_routes', 'Murad Quliyev', true,
    'ZeroShock marşrut planlayıcısı ilə 1 gündə 5 nöqtəni piyada gəzdim — vaxt itkisi sıfır oldu. Kimdəsə Seul üçün gizli kafe tövsiyəsi varsa paylaşsın ☕ #seul #koreya #marşrut #kafe',
    null,
    ARRAY['seul', 'koreya', 'marşrut', 'kafe'], ARRAY[]::text[], ARRAY['routes', 'local_cafes'],
    16, 2, now() - interval '1 day'
  ),
  (
    '00000000-0000-4000-8000-000000000106', null, 'tural.eliyev', 'Tural Əliyev', false,
    'İçərişəhərin dar küçələrində səhər gəzintisi və @aysel.travels ilə Qız Qalası ətrafında foto tur. Öz şəhərimizə turist gözü ilə baxmaq başqa zövqdür! #bakı #azərbaycan #foto #kəşf',
    null,
    ARRAY['bakı', 'azərbaycan', 'foto', 'kəşf'], ARRAY['aysel.travels'], ARRAY['photography', 'architecture'],
    28, 6, now() - interval '2 days'
  )
on conflict (id) do nothing;
