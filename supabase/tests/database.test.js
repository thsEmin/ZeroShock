// Runs the migrations in PGlite (Postgres in-process) and checks access rules, limits and alerts.
// The schedule migration is left out: it needs pg_cron, pg_net and Vault, which only Supabase has.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const dir = new URL('../migrations/', import.meta.url);
const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
const C = '00000000-0000-0000-0000-00000000000c';
const D = '00000000-0000-0000-0000-00000000000d';
let db;

const rows = async (sql, params) => (await db.query(sql, params)).rows;
/** Runs SQL the way the API does for a role, then goes back to the owner. */
async function as(role, user, sql, params) {
  await db.exec(`set role ${role}; select set_config('test.uid', '${user ?? ''}', false);`);
  try {
    return await rows(sql, params);
  } finally {
    await db.exec(`reset role; select set_config('test.uid', '', false);`);
  }
}

before(async () => {
  db = new PGlite();
  // What Supabase provides: roles, auth.users, auth.uid() and grants on new tables.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}'::jsonb, email text, created_at timestamptz default now(), last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const file of readdirSync(dir).sort()) {
    if (!file.includes('alert_schedule')) await db.exec(readFileSync(new URL(file, dir), 'utf8'));
  }
  await db.exec(`insert into auth.users (id, raw_user_meta_data) values ('${A}', '{"full_name":"Alice Example"}'), ('${B}', '{}');
    insert into public.profiles (id, language) values ('${A}', 'en'), ('${B}', 'ru')
    on conflict (id) do update set language = excluded.language;`);
});

test('people see and change only their own profile', async () => {
  assert.equal((await as('authenticated', A, 'select id from profiles')).length, 1);
  assert.equal((await as('authenticated', A, `update profiles set language = 'az' where id = '${B}' returning id`)).length, 0);
  assert.equal((await as('anon', null, 'select id from profiles').catch(() => [])).length, 0);
  await assert.rejects(as('authenticated', A, `update profiles set trip_start = '2026-12-20', trip_end = '2026-12-10' where id = '${A}'`));
  assert.equal((await as('authenticated', A, `update profiles set trip_start = '2026-12-10', trip_end = '2026-12-20' where id = '${A}' returning id`)).length, 1);
});

test('server-only tables and functions stay closed', async () => {
  for (const role of ['anon', 'authenticated']) {
    for (const t of ['push_tokens', 'inbound_addresses', 'live_cache']) await assert.rejects(as(role, A, `select * from ${t}`), new RegExp('permission denied'), `${role} ${t}`);
    for (const t of ['guide_usage', 'fx_rates']) assert.equal((await as(role, A, `select * from ${t}`)).length, 0, `${role} ${t}`);
    await assert.rejects(as(role, A, `select take_slot('x','y',1,1,'guest',1,1)`), /permission denied/);
    await assert.rejects(as(role, A, 'select * from take_due_alerts()'), /permission denied/);
    await assert.rejects(as(role, A, `insert into flights (user_id) values ('${A}')`), /permission denied/);
  }
  for (const f of [`save_push_token('ExpoPushToken[x]')`, 'my_inbound_token()']) await assert.rejects(as('anon', null, `select ${f}`), /permission denied/);
});

test('rate limit: each level, and refusals do not use up wider limits', async () => {
  const take = async (who, group, m = 2, d = 3, g = 5, total = 8) =>
    (await as('service_role', null, 'select take_slot($1,$2,$3,$4,$5,$6,$7) as r', ['t', who, m, d, group, g, total]))[0].r;
  assert.equal(await take('a', 'guest'), null);
  assert.equal(await take('a', 'guest'), null);
  assert.equal(await take('a', 'guest'), 'minute');
  assert.equal(await take('a', 'guest', 99, 2), 'day');
  // Two guest requests counted so far; three more fit, then guests stop while users go on.
  for (const w of ['b', 'c', 'd']) assert.equal(await take(w, 'guest'), null);
  assert.equal(await take('e', 'guest'), 'group');
  assert.equal(await take('u1', 'user', 2, 3, 8), null);
  assert.equal(await take('u2', 'user', 2, 3, 8), null);
  assert.equal(await take('u3', 'user', 2, 3, 8), null);
  assert.equal(await take('u4', 'user', 2, 3, 8), 'total');
});

test('push tokens move to the newest owner and only the owner can drop them', async () => {
  const save = (u, t) => as('authenticated', u, 'select save_push_token($1)', [t]);
  await save(A, 'ExponentPushToken[one]');
  await save(B, 'ExponentPushToken[one]');
  assert.deepEqual(await rows('select user_id from push_tokens'), [{ user_id: B }]);
  await as('authenticated', A, 'select drop_push_token($1)', ['ExponentPushToken[one]']);
  assert.equal((await rows('select 1 from push_tokens')).length, 1);
  await assert.rejects(save(A, 'not a token'));
  for (let i = 0; i < 12; i++) await save(A, `ExponentPushToken[${i}]`);
  assert.equal((await rows('select 1 from push_tokens where user_id = $1', [A])).length, 10);
  assert.equal((await rows(`select 1 from push_tokens where token = 'ExponentPushToken[11]'`)).length, 1);
});

test('forwarding address: one private token per person', async () => {
  const mine = async (u) => (await as('authenticated', u, 'select my_inbound_token() as t'))[0].t;
  const a = await mine(A);
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(await mine(A), a);
  assert.notEqual(await mine(B), a);
});

test('alerts: due once, only for the main flight, and respecting the settings', async () => {
  const add = (user, number, departs, arrives, alerts = true) => rows(
    `insert into flights (user_id, flight_number, from_iata, to_iata, dest_iso2, departs_at, arrives_at, departs_on, sends_alerts)
     values ($1, $2, 'GYD', 'HND', 'JP', now() + $3::interval, now() + $4::interval, current_date, $5)`, [user, number, departs, arrives, alerts]);
  await add(A, 'J21', '4 days 12 hours', '5 days');
  await add(A, 'J22', '-10 hours', '-5 minutes');
  await add(A, 'J23', '-9 hours', '-5 minutes', false);
  await add(A, 'J24', '2 days', '3 days');
  await add(A, 'J25', '-20 hours', '-8 hours');
  await add(B, 'J26', '4 days 12 hours', '5 days');
  await rows(`update profiles set alerts = '{"fiveDaysBefore": false}' where id = $1`, [B]);
  const due = await as('service_role', null, 'select * from take_due_alerts() order by kind');
  assert.deepEqual(due, [
    { kind: 'fiveDaysBefore', user_id: A, dest_iso2: 'JP', lang: 'en' },
    { kind: 'onLanding', user_id: A, dest_iso2: 'JP', lang: 'en' },
  ]);
  assert.equal((await as('service_role', null, 'select * from take_due_alerts()')).length, 0);
  assert.equal((await as('authenticated', B, 'select flight_number from flights')).length, 1);
});

test('guide search finds entries in Azerbaijani typed without accents', async () => {
  const hit = await as('service_role', null, `select title from search_kb('JP', 'AZ', 'az', 'bexsis vermek lazimdir?', 3)`);
  assert.equal(hit[0].title, 'Yaponiya: bəxşiş');
});

test('the unused comparisons table is gone', async () => {
  assert.equal((await rows(`select to_regclass('public.comparisons') as t`))[0].t, null);
});

test('public profiles, unique usernames, and follows enforce RLS and constraints', async () => {
  await db.exec(`
    insert into public.public_profiles (id, username, full_name)
    values ('${A}', 'alice_travel', 'Alice Example'), ('${B}', 'bob_nomad', 'Bob')
    on conflict (id) do update set username = excluded.username, full_name = excluded.full_name;
  `);
  // Everyone can read public profiles
  assert.equal((await as('anon', null, 'select username from public_profiles')).length >= 2, true);
  // Duplicate username rejected
  await assert.rejects(as('authenticated', B, `update public_profiles set username = 'alice_travel' where id = '${B}'`));
  // Invalid username rejected
  await assert.rejects(as('authenticated', B, `update public_profiles set username = 'AB' where id = '${B}'`));
  // Cannot mutate another user's public profile
  assert.equal((await as('authenticated', A, `update public_profiles set bio = 'hack' where id = '${B}' returning id`)).length, 0);
  // Follows: can follow another user, cannot follow self, cannot spoof follower_id
  assert.equal((await as('authenticated', A, `insert into user_follows (follower_id, following_id) values ('${A}', '${B}') returning follower_id`)).length, 1);
  await assert.rejects(as('authenticated', A, `insert into user_follows (follower_id, following_id) values ('${A}', '${A}')`));
  await assert.rejects(as('authenticated', A, `insert into user_follows (follower_id, following_id) values ('${B}', '${A}')`));
});

test('usernames follow Instagram rules and the name given at sign-up is kept when free', async () => {
  const free = async (u) => (await as('anon', null, 'select username_available($1) as ok', [u]))[0].ok;
  assert.equal(await free('alice_travel'), false);
  assert.equal(await free('new.name_1'), true);
  for (const bad of ['.dot', 'dot.', 'a..b', 'Upper', 'has space', 'x'.repeat(31), '']) assert.equal(await free(bad), false, bad);
  assert.equal(await free('x'.repeat(30)), true);
  const community = (await rows('select username from public.community_profiles limit 1'))[0].username;
  assert.equal(await free(community), false);
  await assert.rejects(as('authenticated', B, `update public_profiles set username = '${community}' where id = '${B}'`));

  await rows(`insert into auth.users (id, raw_user_meta_data) values ($1, '{"full_name":"Carol","username":"Carol.Trips"}'), ($2, '{"full_name":"Dan","username":"alice_travel"}')`, [C, D]);
  const [c, d] = await rows('select id, username, username_chosen from public_profiles where id in ($1, $2) order by username', [C, D]);
  assert.deepEqual([c.username, c.username_chosen], ['carol.trips', true]);
  assert.match(d.username, /^dan_/);
  assert.equal(d.username_chosen, false);
});

test('a username can change at most twice in 14 days; the first pick does not count', async () => {
  const rename = (u) => as('authenticated', D, `update public_profiles set username = $1, username_chosen = true where id = '${D}' returning username`, [u]);
  await rename('dan.first'); // replaces the made-up name: free
  await rename('dan.second');
  await rename('dan.third');
  await assert.rejects(rename('dan.fourth'), /username_change_limit/);
  // Saving the profile without changing the name still works.
  assert.equal((await rename('dan.third')).length, 1);
  // Changes older than 14 days no longer count.
  await rows(`update username_changes set changed_at = now() - interval '15 days' where user_id = $1`, [D]);
  assert.equal((await rename('dan.fourth'))[0].username, 'dan.fourth');
  await assert.rejects(as('authenticated', D, 'select * from username_changes'), /permission denied/);
});

test('private accounts: follow requests, accepting, and going public', async () => {
  const follows = async (from, to) => (await rows('select 1 from user_follows where follower_id = $1 and following_id = $2', [from, to])).length === 1;
  await as('authenticated', B, `update public_profiles set is_private = true where id = '${B}'`);
  // A followed B before it went private and stays; C must ask.
  await assert.rejects(as('authenticated', C, `insert into user_follows (follower_id, following_id) values ('${C}', '${B}')`));
  await as('authenticated', C, `insert into follow_requests (requester_id, target_id) values ('${C}', '${B}')`);
  await assert.rejects(as('authenticated', A, `insert into follow_requests (requester_id, target_id) values ('${A}', '${B}')`));
  await assert.rejects(as('authenticated', B, `insert into follow_requests (requester_id, target_id) values ('${B}', '${C}')`)); // C is public
  // Only the two sides see a request; only the target can accept it.
  assert.equal((await as('authenticated', B, 'select * from follow_requests')).length, 1);
  assert.equal((await as('authenticated', A, 'select * from follow_requests')).length, 0);
  await assert.rejects(as('authenticated', A, `select accept_follow_request('${C}')`));
  await as('authenticated', B, `select accept_follow_request('${C}')`);
  assert.equal(await follows(C, B), true);
  assert.equal((await rows('select 1 from follow_requests')).length, 0);
  // B removes a follower; D asks, then B goes public and D is let in.
  assert.equal((await as('authenticated', B, `delete from user_follows where follower_id = '${C}' and following_id = '${B}' returning 1`)).length, 1);
  await as('authenticated', D, `insert into follow_requests (requester_id, target_id) values ('${D}', '${B}')`);
  await as('authenticated', B, `update public_profiles set is_private = false where id = '${B}'`);
  assert.equal(await follows(D, B), true);
  assert.equal((await rows('select 1 from follow_requests')).length, 0);
  // Friends: following each other.
  await as('authenticated', B, `insert into user_follows (follower_id, following_id) values ('${B}', '${D}')`);
  assert.equal((await follows(B, D)) && (await follows(D, B)), true);
});

test('seeded 100 Azerbaijani community profiles have unique first names and valid follow graph', async () => {
  const counts = await rows(`
    select
      count(*)::int as total,
      count(distinct split_part(full_name, ' ', 1))::int as unique_first_names
    from public.community_profiles
  `);
  assert.equal(counts[0].total, 100);
  assert.equal(counts[0].unique_first_names, 100);

  const edgeStats = await rows(`select count(*)::int as total from public.community_follows`);
  assert.equal(edgeStats[0].total >= 400, true);

  const publicRead = await as('anon', null, `select username from public.community_profiles limit 5`);
  assert.equal(publicRead.length, 5);

  const avatarStats = await rows(`
    select
      count(*) filter (where avatar_url like 'data:image/jpeg;base64,%')::int as with_avatar,
      count(*) filter (where avatar_url is null)::int as without_avatar
    from public.community_profiles
  `);
  assert.equal(avatarStats[0].with_avatar >= 75, true);
  assert.equal(avatarStats[0].without_avatar > 0, true);
});

test('community posts, interactions, notifications, and DMs enforce RLS and triggers', async () => {
  const [post] = await as(
    'authenticated',
    C,
    `insert into community_posts (author_id, author_username, author_name, content, hashtags, mentions)
     values ('${C}', 'carol.trips', 'Carol', 'Hello #tokio @dan.fourth', ARRAY['tokio'], ARRAY['dan.fourth'])
     returning id`
  );
  assert.ok(post?.id);

  // D likes, comments, and reposts C's post -> triggers 3 notifications for C
  await as('authenticated', D, `insert into post_likes (post_id, user_id, username) values ('${post.id}', '${D}', 'dan.fourth')`);
  await as('authenticated', D, `insert into post_comments (post_id, author_id, author_username, author_name, content) values ('${post.id}', '${D}', 'dan.fourth', 'Dan', 'Nice photo!')`);
  await as('authenticated', D, `insert into post_reposts (post_id, user_id, username) values ('${post.id}', '${D}', 'dan.fourth')`);
  await as('authenticated', D, `insert into post_saves (post_id, user_id) values ('${post.id}', '${D}')`);

  const cNotifs = await as('authenticated', C, `select kind from user_notifications order by created_at asc`);
  assert.deepEqual(cNotifs.map((r) => r.kind), ['follow_accepted', 'post_like', 'post_comment', 'post_repost']);

  // Only D sees D's saved posts; C sees 0 rows in post_saves
  assert.equal((await as('authenticated', C, `select * from post_saves`)).length, 0);
  assert.equal((await as('authenticated', D, `select * from post_saves`)).length, 1);

  // Cannot spoof another user's post or DM sender
  await assert.rejects(
    as('authenticated', D, `insert into community_posts (author_id, author_username, author_name, content) values ('${C}', 'carol.trips', 'Carol', 'spoof')`)
  );

  // Direct message between C and D: visible only to C and D, not B
  await as('authenticated', C, `insert into direct_messages (sender_id, sender_username, recipient_id, recipient_username, content, shared_post_id) values ('${C}', 'carol.trips', '${D}', 'dan.fourth', 'Check this', '${post.id}')`);
  assert.equal((await as('authenticated', D, `select * from direct_messages`)).length, 1);
  assert.equal((await as('authenticated', B, `select * from direct_messages`)).length, 0);

  // Comment replies, likes, and post-owner deletion
  const [parentComment] = await rows(`select id from post_comments where post_id = $1 limit 1`, [post.id]);
  const [reply] = await as(
    'authenticated',
    B,
    `insert into post_comments (post_id, author_id, author_username, author_name, content, parent_comment_id)
     values ('${post.id}', '${B}', 'bob_nomad', 'Bob', 'Agreed!', '${parentComment.id}')
     returning id`
  );
  await as('authenticated', C, `insert into comment_likes (comment_id, user_id) values ('${reply.id}', '${C}')`);
  assert.equal((await rows(`select count(*)::int as n from comment_likes where comment_id = $1`, [reply.id]))[0].n, 1);
  // Post owner (C) can delete D's comment; unrelated B cannot delete D's comment
  assert.equal((await as('authenticated', B, `delete from post_comments where id = '${parentComment.id}' returning id`)).length, 0);
  assert.equal((await as('authenticated', C, `delete from post_comments where id = '${parentComment.id}' returning id`)).length, 1);
});

test('deleting an account removes everything stored for it', async () => {
  await rows('delete from auth.users where id = $1', [A]);
  for (const t of ['profiles where id', 'public_profiles where id', 'user_follows where follower_id', 'flights where user_id', 'push_tokens where user_id', 'inbound_addresses where user_id']) {
    assert.equal((await rows(`select 1 from ${t} = $1`, [A])).length, 0, t);
  }
  assert.equal((await rows('select 1 from profiles where id = $1', [B])).length, 1);
});

test('visits are private to the traveller who made them', async () => {
  const E = 'e1000000-0000-0000-0000-000000000000';
  const F = 'f1000000-0000-0000-0000-000000000000';
  await db.exec(`insert into auth.users (id) values ('${E}'), ('${F}')`);
  await as('authenticated', E, `insert into user_visits (user_id, kind, key) values ('${E}', 'country', 'FR'), ('${E}', 'place', 'FR-eiffel')`);
  assert.equal((await as('authenticated', E, 'select key from user_visits')).length, 2);
  assert.equal((await as('authenticated', F, 'select key from user_visits')).length, 0);
  await assert.rejects(as('authenticated', F, `insert into user_visits (user_id, kind, key) values ('${E}', 'country', 'JP')`));
  await assert.rejects(as('authenticated', E, `insert into user_visits (user_id, kind, key) values ('${E}', 'city', 'Paris')`));
  await assert.rejects(as('anon', null, 'select * from user_visits'), /permission denied/);
});

test('profile photo: only the owner can set it, everyone can see it', async () => {
  const set = (who) => as('authenticated', who, `update public_profiles set avatar_url = 'data:image/jpeg;base64,AA' where id = '${C}' returning id`);
  assert.equal((await set(D)).length, 0);
  assert.equal((await set(C)).length, 1);
  assert.equal((await as('anon', null, `select avatar_url from public_profiles where id = '${C}'`))[0].avatar_url, 'data:image/jpeg;base64,AA');
});

test('moderation: reports, auto-hide, blocking, limits and staff-only actions', async () => {
  const [M, N, O, P, Q, S] = ['a2', 'b2', 'c2', 'd2', 'e2', 'f2'].map((x) => `${x}000000-0000-0000-0000-000000000000`);
  await db.exec(`insert into auth.users (id, email) values ('${M}', 'mod@x.az'), ('${N}', 'n@x.az'), ('${O}', 'o@x.az'), ('${P}', 'p@x.az'), ('${Q}', 'q@x.az'), ('${S}', 'admin@x.az');
    insert into staff_members (user_id, role) values ('${M}', 'moderator'), ('${S}', 'admin');`);
  const user = (u, sql) => as('authenticated', u, sql);
  const post = async (u, text) => (await user(u, `insert into community_posts (author_id, author_username, author_name, content) values ('${u}', 'x', 'X', '${text}') returning id`))[0].id;
  const report = (u, type, id, reason = 'spam') => user(u, `select submit_report('${type}', '${id}', '${reason}', 'details') as r`).then((r) => r[0].r);
  const visible = async (u, id) => (await user(u, `select 1 from community_posts where id = '${id}'`)).length === 1;

  // Staff tables and actions stay closed to everyone else.
  await assert.rejects(user(N, 'select * from staff_members'), /permission denied/);
  assert.equal((await user(N, 'select * from reports')).length, 0);
  assert.equal((await user(N, 'select my_staff_role() as r'))[0].r, null);
  assert.equal((await user(M, 'select my_staff_role() as r'))[0].r, 'moderator');
  await assert.rejects(user(N, 'select * from mod_queue()'), /not_allowed/);
  await assert.rejects(user(N, `select mod_warn('${O}', 'x')`), /not_allowed/);
  await assert.rejects(as('anon', null, `select submit_report('post', '${M}', 'spam')`), /permission denied/);
  await assert.rejects(user(N, `select mod_apply_ban('${N}', '${O}', true, 'x')`), /permission denied/);

  // Reports: one per person per item, not on your own content, and 3 people hide a post.
  const spam = await post(N, 'Buy followers now');
  await assert.rejects(report(N, 'post', spam), /own_content/);
  assert.equal(await report(O, 'post', spam), 'ok');
  assert.equal(await report(O, 'post', spam), 'duplicate');
  assert.equal(await report(P, 'post', spam), 'ok');
  assert.equal(await visible(Q, spam), true);
  assert.equal(await report(Q, 'post', spam, 'scam'), 'ok');
  assert.equal(await visible(Q, spam), false, 'auto-hidden after 3 reports');
  assert.equal(await visible(N, spam), true, 'the author still sees it');
  assert.equal(await visible(M, spam), true, 'staff still see it');
  await assert.rejects(user(Q, `insert into post_likes (post_id, user_id, username) values ('${spam}', '${Q}', 'q')`));
  assert.equal((await user(N, `update community_posts set hidden_at = null where id = '${spam}' returning id`)).length, 0, 'authors cannot un-hide');

  const [item] = await user(M, 'select * from mod_queue()');
  assert.equal(item.target_id, spam);
  assert.equal(item.report_count, 3);
  assert.equal(item.is_hidden, true);
  assert.deepEqual([...item.reasons].sort(), ['scam', 'spam']);
  assert.equal(item.snapshot.content, 'Buy followers now');
  // Dismissing brings an auto-hidden post back; it is all in the audit log.
  assert.equal((await user(M, `select mod_resolve_target('post', '${spam}', 'dismissed', 'fine') as n`))[0].n, 3);
  assert.equal(await visible(Q, spam), true);
  assert.equal((await user(M, 'select * from mod_queue()')).length, 0);
  assert.deepEqual((await user(M, 'select action from admin_audit_log order by id')).map((r) => r.action), ['auto_hide', 'resolve_dismissed']);
  assert.equal((await user(N, 'select * from admin_audit_log')).length, 0);

  // Hiding by hand; only admins delete, and the text stays in the log.
  await user(M, `select mod_set_hidden('post', '${spam}', true, 'spam')`);
  assert.equal(await visible(O, spam), false);
  await assert.rejects(user(M, `select mod_delete_content('post', '${spam}', 'spam')`), /not_allowed/);
  await user(S, `select mod_delete_content('post', '${spam}', 'spam')`);
  assert.equal((await rows(`select 1 from community_posts where id = '${spam}'`)).length, 0);
  assert.equal((await rows(`select details->>'content' as c from admin_audit_log where action = 'delete'`))[0].c, 'Buy followers now');

  // DMs: only a message you received, with the chat around it.
  await user(N, `insert into direct_messages (sender_id, sender_username, recipient_id, recipient_username, content) values ('${N}', 'n', '${O}', 'o', 'first'), ('${N}', 'n', '${O}', 'o', 'rude')`);
  const [dm] = await rows(`select id from direct_messages where content = 'rude'`);
  await assert.rejects(report(P, 'dm', dm.id), /not_found/);
  assert.equal(await report(O, 'dm', dm.id, 'harassment'), 'ok');
  assert.equal((await rows(`select jsonb_array_length(snapshot->'context') as n from reports where target_type = 'dm'`))[0].n, 2);

  // Blocking (profile_actions): the blocker stops seeing them; they can no longer message, follow or comment.
  const hello = await post(O, 'Hello from O');
  const pPost = await post(P, 'Hello from P');
  const [{ username: pName }] = await rows(`select username from public_profiles where id = '${P}'`);
  await user(O, `insert into profile_actions (actor_id, target_username, action_kind) values ('${O}', '${pName}', 'block')`);
  assert.equal(await visible(O, pPost), false);
  await assert.rejects(user(P, `insert into direct_messages (sender_id, sender_username, recipient_id, recipient_username, content) values ('${P}', 'p', '${O}', 'o', 'hi')`));
  await assert.rejects(user(P, `insert into user_follows (follower_id, following_id) values ('${P}', '${O}')`));
  await assert.rejects(user(P, `insert into post_comments (post_id, author_id, author_username, author_name, content) values ('${hello}', '${P}', 'p', 'P', 'hey')`));
  await assert.rejects(user(P, `insert into post_likes (post_id, user_id, username) values ('${hello}', '${P}', 'p')`));
  await user(O, `delete from profile_actions where actor_id = '${O}'`);
  await user(P, `insert into post_likes (post_id, user_id, username) values ('${hello}', '${P}', 'p')`);

  // Profile reports from the app land in the same queue.
  await user(O, `insert into profile_reports (reporter_id, target_username, reason) values ('${O}', '${pName}', 'impersonation')`);
  assert.equal((await rows(`select target_id from reports where target_type = 'user'`))[0].target_id, P);

  // Limits: limited may like but not post; suspended may do neither; it ends on its own.
  await user(M, `select mod_set_status('${Q}', 'limited', now() + interval '1 day', 'cool down')`);
  assert.equal((await user(Q, 'select status from my_account_status()'))[0].status, 'limited');
  await assert.rejects(post(Q, 'still here'));
  await user(Q, `insert into post_likes (post_id, user_id, username) values ('${hello}', '${Q}', 'q')`);
  await user(M, `select mod_set_status('${Q}', 'suspended', now() + interval '1 day', 'again')`);
  await assert.rejects(user(Q, `insert into post_reposts (post_id, user_id, username) values ('${hello}', '${Q}', 'q')`));
  await rows(`update account_status set until = now() - interval '1 minute' where user_id = '${Q}'`);
  assert.equal((await user(Q, 'select status from my_account_status()'))[0].status, 'active');
  assert.ok(await post(Q, 'back again'));
  await assert.rejects(user(M, `select mod_set_status('${S}', 'suspended', null, 'x')`), /not_allowed/, 'moderators cannot limit staff');
  await assert.rejects(user(M, `select mod_set_status('${Q}', 'banned', null, 'x')`), /bad_status/);
  assert.equal((await user(Q, `select kind from user_notifications where kind = 'moderation'`)).length, 2);
  await assert.rejects(user(N, `insert into user_notifications (recipient_id, actor_id, actor_username, actor_name, kind) values ('${O}', '${N}', 'n', 'N', 'moderation')`));

  // Ban (from the edge function) hides everything and unban brings it back.
  await as('service_role', null, `select mod_apply_ban('${S}', '${Q}', true, 'scam')`);
  assert.equal((await user(O, `select 1 from community_posts where author_id = '${Q}'`)).length, 0);
  await assert.rejects(user(M, `select mod_set_status('${Q}', 'active', null, 'x')`), /is_banned/);
  await as('service_role', null, `select mod_apply_ban('${S}', '${Q}', false, 'appeal')`);
  assert.equal((await user(O, `select 1 from community_posts where author_id = '${Q}'`)).length, 1);

  // Username reset does not count toward the change limit and follows into posts.
  await rows(`update public_profiles set username_chosen = true where id = '${O}'`);
  const [{ name }] = await user(M, `select mod_reset_username('${O}', 'offensive') as name`);
  assert.equal((await rows(`select username from public_profiles where id = '${O}'`))[0].username, name);
  assert.equal((await rows(`select author_username from community_posts where id = '${hello}'`))[0].author_username, name);

  // Staff screens.
  const users = await user(M, `select * from mod_users('o@x.az')`);
  assert.equal(users.length, 1);
  assert.equal(users[0].id, O);
  assert.equal((await user(M, `select * from mod_users('', 'staff')`)).length, 2);
  const stats = (await user(M, 'select mod_stats() as s'))[0].s;
  assert.equal(stats.open_reports, 2);
  await assert.rejects(user(N, 'select mod_stats()'), /not_allowed/);
});

test('moderation privacy: nobody can look up other people\'s limits or blocks, or who hid a post', async () => {
  const [X, Y, Z] = ['a3', 'b3', 'c3'].map((x) => `${x}000000-0000-0000-0000-000000000000`);
  await db.exec(`insert into auth.users (id) values ('${X}'), ('${Y}'), ('${Z}');
    insert into account_status (user_id, status, until) values ('${Y}', 'suspended', now() + interval '1 day');`);
  const [{ username: zName }] = await rows(`select username from public_profiles where id = '${Z}'`);
  await as('authenticated', Y, `insert into profile_actions (actor_id, target_username, action_kind) values ('${Y}', '${zName}', 'block')`);

  await assert.rejects(as('anon', null, `select can_post('${Y}')`), /permission denied/);
  assert.equal((await as('authenticated', X, `select can_post('${Y}') as r`))[0].r, false, 'only answers about yourself');
  assert.equal((await as('authenticated', Y, `select can_post('${Y}') as r`))[0].r, false);
  assert.equal((await as('authenticated', X, `select can_post('${X}') as r`))[0].r, true);

  assert.equal((await as('authenticated', X, `select blocked_between('${Y}', '${Z}') as r`))[0].r, false, 'not about other people');
  assert.equal((await as('authenticated', Z, `select blocked_between('${Z}', '${Y}') as r`))[0].r, true);
  await assert.rejects(as('authenticated', X, `select blocked_by('${Y}', '${Z}')`), /permission denied/);

  assert.equal((await rows(`select 1 from information_schema.columns where table_name in ('community_posts', 'post_comments') and column_name = 'hidden_by'`)).length, 0);
});
