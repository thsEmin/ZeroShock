import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { PublicTravelerProfile } from '../data/badges';
import {
  extractHashtagsAndMentions,
  SEEDED_COMMUNITY_POSTS,
  SEEDED_POST_COMMENTS,
  SEEDED_USER_REPOSTS,
  type CommunityNotification,
  type CommunityPost,
  type DirectMessage,
  type PollOption,
  type PostComment,
} from '../data/communityPosts';
import { getSeedAvatarUrl } from '../data/seedAvatars';
import { useAppStore } from '../state/useAppStore';
import { fetchPublicProfileByUsername, normalizeUsername } from './publicProfileSync';
import { supabase } from './supabase';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What a guest has liked, saved, sent or received: nothing, whatever an earlier account left on this device. */
const NONE: never[] = [];

type DbPostRow = {
  id: string;
  author_id: string | null;
  author_username: string;
  author_name: string;
  author_is_private: boolean;
  content: string;
  image_url: string | null;
  poll_options: { id?: string; text?: string }[] | null;
  hashtags: string[] | null;
  mentions: string[] | null;
  interests: string[] | null;
  repost_of_id: string | null;
  initial_likes: number | null;
  initial_reposts: number | null;
  created_at: string;
  hidden_at?: string | null;
};

type DbPollVoteRow = { post_id: string; option_id: string; user_id: string };

type DbCommentRow = {
  id: string;
  post_id: string;
  author_id: string;
  author_username: string;
  author_name: string;
  content: string;
  mentions: string[] | null;
  parent_comment_id?: string | null;
  created_at: string;
};

type DbNotifRow = {
  id: string;
  actor_username: string;
  actor_name: string;
  kind: CommunityNotification['kind'];
  post_id: string | null;
  preview: string | null;
  is_read: boolean;
  created_at: string;
};

type DbDmRow = {
  id: string;
  sender_username: string;
  recipient_id: string | null;
  recipient_username: string;
  content: string;
  shared_post_id: string | null;
  is_read: boolean;
  created_at: string;
};

function makeLocalId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Formats relative time concisely for Community posts, notifications, and messages. */
export function formatRelativeTime(iso: string, lang: 'az' | 'en' | 'ru'): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return lang === 'az' ? 'indi' : lang === 'ru' ? 'сейчас' : 'now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return lang === 'az' ? `${min} dəq` : lang === 'ru' ? `${min} мин` : `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return lang === 'az' ? `${hr} s` : lang === 'ru' ? `${hr} ч` : `${hr}h`;
  const days = Math.floor(hr / 24);
  return lang === 'az' ? `${days} g` : lang === 'ru' ? `${days} д` : `${days}d`;
}

/** Current profile photos of the given accounts. A failure only means initials are shown. */
async function fetchAvatars(ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (!supabase || unique.length === 0) return new Map();
  const { data } = await supabase.from('public_profiles').select('id, avatar_url').in('id', unique);
  const rows = (data ?? []) as { id: string; avatar_url: string | null }[];
  return new Map(rows.flatMap((r) => (r.avatar_url ? [[r.id, r.avatar_url] as const] : [])));
}

/** Turns the stored poll choices into UI options, filling in the running vote counts. */
function mapPollOptions(
  raw: { id?: string; text?: string }[] | null | undefined,
  counts: Record<string, number> | undefined
): PollOption[] | null {
  if (!Array.isArray(raw)) return null;
  const options: PollOption[] = raw
    .filter((o) => o && typeof o.text === 'string')
    .map((o, idx) => {
      const id = o.id || `o${idx + 1}`;
      return { id, text: o.text as string, votes: counts?.[id] ?? 0 };
    });
  return options.length >= 2 ? options : null;
}

async function fetchFeedSnapshot(userId: string | undefined) {
  if (!supabase) return null;
  try {
    const [postsRes, likesRes, repostsRes, commentsRes, savesRes, commentLikesRes, pollVotesRes] = await Promise.all([
      supabase.from('community_posts').select('*').order('created_at', { ascending: false }).limit(80),
      supabase.from('post_likes').select('post_id, user_id').limit(1000),
      supabase.from('post_reposts').select('post_id, user_id, username, created_at').limit(1000),
      supabase.from('post_comments').select('*').order('created_at', { ascending: true }).limit(500),
      userId
        ? supabase.from('post_saves').select('post_id').eq('user_id', userId).limit(500)
        : Promise.resolve({ data: null, error: null }),
      supabase.from('comment_likes').select('comment_id, user_id').limit(1000),
      supabase.from('post_poll_votes').select('post_id, option_id, user_id').limit(2000),
    ]);

    if (postsRes.error) return null;

    // Counts hold other people's rows only: your own like or repost is added from the app state when the
    // list is built, so the number follows the button as soon as you tap it.
    const likesCountByPost: Record<string, number> = {};
    const myLikes: string[] = [];
    for (const row of (likesRes.data ?? []) as { post_id: string; user_id: string }[]) {
      if (userId && row.user_id === userId) myLikes.push(row.post_id);
      else likesCountByPost[row.post_id] = (likesCountByPost[row.post_id] ?? 0) + 1;
    }

    const repostsCountByPost: Record<string, number> = {};
    const myReposts: string[] = [];
    const myRepostTimestamps: Record<string, string> = {};
    const repostsByUsername: Record<string, { postId: string; createdAt: string }[]> = {};
    for (const row of (repostsRes.data ?? []) as { post_id: string; user_id: string; username?: string; created_at?: string }[]) {
      if (userId && row.user_id === userId) {
        myReposts.push(row.post_id);
        if (row.created_at) myRepostTimestamps[row.post_id] = row.created_at;
      } else {
        repostsCountByPost[row.post_id] = (repostsCountByPost[row.post_id] ?? 0) + 1;
      }
      const actor = normalizeUsername(row.username ?? '');
      if (actor) {
        const arr = repostsByUsername[actor] ?? [];
        arr.push({ postId: row.post_id, createdAt: row.created_at ?? new Date().toISOString() });
        repostsByUsername[actor] = arr;
      }
    }

    const commentLikeCounts: Record<string, number> = {};
    const myCommentLikes: string[] = [];
    if (!commentLikesRes.error) {
      for (const row of (commentLikesRes.data ?? []) as { comment_id: string; user_id: string }[]) {
        if (userId && row.user_id === userId) myCommentLikes.push(row.comment_id);
        else commentLikeCounts[row.comment_id] = (commentLikeCounts[row.comment_id] ?? 0) + 1;
      }
    }

    // Poll votes behave like likes: other people's votes are counted here, your own comes from app state.
    const pollCountsByPost: Record<string, Record<string, number>> = {};
    const myPollVotes: Record<string, string> = {};
    if (!pollVotesRes.error) {
      for (const row of (pollVotesRes.data ?? []) as DbPollVoteRow[]) {
        if (userId && row.user_id === userId) {
          myPollVotes[row.post_id] = row.option_id;
        } else {
          const perOption = pollCountsByPost[row.post_id] ?? (pollCountsByPost[row.post_id] = {});
          perOption[row.option_id] = (perOption[row.option_id] ?? 0) + 1;
        }
      }
    }

    const commentsByPost: Record<string, PostComment[]> = {};
    for (const c of (commentsRes.data ?? []) as DbCommentRow[]) {
      const mapped: PostComment = {
        id: c.id,
        postId: c.post_id,
        authorId: c.author_id,
        authorUsername: c.author_username,
        authorName: c.author_name || c.author_username,
        content: c.content,
        mentions: Array.isArray(c.mentions) ? c.mentions : [],
        parentCommentId: c.parent_comment_id ?? null,
        likesCount: commentLikeCounts[c.id] ?? 0,
        createdAt: c.created_at,
      };
      const arr = commentsByPost[c.post_id];
      if (arr) arr.push(mapped);
      else commentsByPost[c.post_id] = [mapped];
    }

    const avatars = await fetchAvatars([
      ...((postsRes.data ?? []) as DbPostRow[]).map((p) => p.author_id),
      ...((commentsRes.data ?? []) as DbCommentRow[]).map((c) => c.author_id),
    ]);
    for (const list of Object.values(commentsByPost)) {
      for (const c of list) {
        c.authorAvatarUrl = avatars.get(c.authorId ?? '') ?? getSeedAvatarUrl(c.authorUsername) ?? null;
      }
    }

    const seededById = new Map(SEEDED_COMMUNITY_POSTS.map((p) => [p.id, p]));
    const mappedPosts: CommunityPost[] = ((postsRes.data ?? []) as DbPostRow[]).map((row) => {
      const localAsset = seededById.get(row.id)?.imageUrl;
      const dbLikes = likesCountByPost[row.id] ?? 0;
      const dbReposts = repostsCountByPost[row.id] ?? 0;
      const seedComments = SEEDED_POST_COMMENTS[row.id]?.length ?? 0;
      const dbComments = commentsByPost[row.id]?.length ?? 0;
      return {
        id: row.id,
        authorId: row.author_id ?? undefined,
        authorUsername: row.author_username,
        authorName: row.author_name || row.author_username,
        authorIsPrivate: row.author_is_private === true,
        authorAvatarUrl: avatars.get(row.author_id ?? '') ?? getSeedAvatarUrl(row.author_username) ?? null,
        content: row.content,
        imageUrl: localAsset ?? row.image_url,
        pollOptions:
          mapPollOptions(row.poll_options, pollCountsByPost[row.id])
          ?? mapPollOptions(seededById.get(row.id)?.pollOptions ?? null, pollCountsByPost[row.id]),
        hashtags: Array.isArray(row.hashtags) ? row.hashtags : [],
        mentions: Array.isArray(row.mentions) ? row.mentions : [],
        interests: Array.isArray(row.interests) ? row.interests : [],
        repostOfId: row.repost_of_id,
        likesCount: (row.initial_likes ?? 0) + dbLikes,
        commentsCount: seedComments + dbComments,
        repostsCount: (row.initial_reposts ?? 0) + dbReposts,
        createdAt: row.created_at,
        isHidden: !!row.hidden_at,
      };
    });

    // Signing out while this was loading must not bring that account's likes and saves back.
    const stillSignedIn = !!userId && (await supabase.auth.getSession()).data.session?.user.id === userId;
    const mySaves = stillSignedIn
      ? ((savesRes.data ?? []) as { post_id: string }[]).map((r) => r.post_id)
      : null;

    return {
      mappedPosts,
      likesCountByPost,
      repostsCountByPost,
      commentsByPost,
      commentLikeCounts,
      myLikes,
      myReposts,
      myRepostTimestamps,
      repostsByUsername,
      mySaves,
      myCommentLikes: commentLikesRes.error ? null : myCommentLikes,
      pollCountsByPost,
      myPollVotes: pollVotesRes.error ? null : myPollVotes,
    };
  } catch {
    return null;
  }
}

type FeedSnapshot = NonNullable<Awaited<ReturnType<typeof fetchFeedSnapshot>>>;

// The last feed loaded, kept while the app is open, so the Community tab and profiles show it at once
// and refresh it quietly. It belongs to one account: another account (or a guest) loads its own.
const FRESH_MS = 30_000;
let cachedFeed: { userId: string | undefined; snap: FeedSnapshot; at: number } | null = null;
let loadingFeed: { userId: string | undefined; promise: Promise<FeedSnapshot | null> } | null = null;

function cachedSnapshot(userId: string | undefined): FeedSnapshot | null {
  return cachedFeed && cachedFeed.userId === userId ? cachedFeed.snap : null;
}

/** Loads the feed once even when several screens ask at the same time. */
function loadSnapshot(userId: string | undefined): Promise<FeedSnapshot | null> {
  if (loadingFeed && loadingFeed.userId === userId) return loadingFeed.promise;
  const promise = fetchFeedSnapshot(userId)
    .then((snap) => {
      if (snap) cachedFeed = { userId, snap, at: Date.now() };
      return snap;
    })
    .finally(() => {
      if (loadingFeed?.promise === promise) loadingFeed = null;
    });
  loadingFeed = { userId, promise };
  return promise;
}

/** Starts loading the feed in the background, so the Community tab has it before it is opened. */
export function prefetchCommunityFeed(userId: string | undefined) {
  if (cachedFeed && cachedFeed.userId === userId && Date.now() - cachedFeed.at < FRESH_MS) return;
  void loadSnapshot(userId);
}

/** Loads posts, likes, comments, reposts, and saves from Supabase and merges with local/seeded state cleanly. */
export function useCommunityFeed(session: Session | null) {
  const userId = session?.user.id;
  const firstUserId = useRef(userId);
  const [remotePosts, setRemotePosts] = useState<CommunityPost[]>(() => cachedSnapshot(userId)?.mappedPosts ?? []);
  const [likeDeltas, setLikeDeltas] = useState<Record<string, number>>(() => cachedSnapshot(userId)?.likesCountByPost ?? {});
  const [repostDeltas, setRepostDeltas] = useState<Record<string, number>>(() => cachedSnapshot(userId)?.repostsCountByPost ?? {});
  const [repostsByUser, setRepostsByUser] = useState<Record<string, { postId: string; createdAt: string }[]>>(
    () => cachedSnapshot(userId)?.repostsByUsername ?? {}
  );
  const [remoteComments, setRemoteComments] = useState<Record<string, PostComment[]>>(() => cachedSnapshot(userId)?.commentsByPost ?? {});
  const [commentLikeCounts, setCommentLikeCounts] = useState<Record<string, number>>(() => cachedSnapshot(userId)?.commentLikeCounts ?? {});
  const [pollDeltas, setPollDeltas] = useState<Record<string, Record<string, number>>>(
    () => cachedSnapshot(userId)?.pollCountsByPost ?? {}
  );
  const [loading, setLoading] = useState(false);

  const userPosts = useAppStore((s) => s.userPosts);
  const userPollVotes = useAppStore((s) => s.userPollVotes);
  const likedPostIds = useAppStore((s) => (userId ? s.likedPostIds : NONE));
  const repostedPostIds = useAppStore((s) => (userId ? s.repostedPostIds : NONE));
  const repostTimestamps = useAppStore((s) => s.repostTimestamps);
  const savedPostIds = useAppStore((s) => (userId ? s.savedPostIds : NONE));
  const likedCommentIds = useAppStore((s) => (userId ? s.likedCommentIds : NONE));
  const deletedCommentIds = useAppStore((s) => s.deletedCommentIds);
  const userComments = useAppStore((s) => s.userComments);
  const ownerUsername = useAppStore((s) => s.username);
  const ownerAvatar = useAppStore((s) => s.avatarUri);
  const blockedUsernames = useAppStore((s) => s.blockedUsernames);
  const restrictedUsernames = useAppStore((s) => s.restrictedUsernames);
  const blockedCommentAuthors = useMemo(
    () => new Set(blockedUsernames.map(normalizeUsername)),
    [blockedUsernames],
  );
  const restrictedCommentAuthors = useMemo(
    () => new Set(restrictedUsernames.map(normalizeUsername)),
    [restrictedUsernames],
  );

  const applySnapshot = useCallback(
    (snap: FeedSnapshot | null) => {
      if (!snap) return;
      setRemotePosts(snap.mappedPosts);
      setLikeDeltas(snap.likesCountByPost);
      setRepostDeltas(snap.repostsCountByPost);
      setRepostsByUser(snap.repostsByUsername);
      setRemoteComments(snap.commentsByPost);
      setCommentLikeCounts(snap.commentLikeCounts);
      setPollDeltas(snap.pollCountsByPost);
      if (snap.myPollVotes) {
        useAppStore.getState().setCommunityRemote({ userPollVotes: snap.myPollVotes });
      }
      if (snap.mySaves !== null) {
        const mergedTimestamps = {
          ...useAppStore.getState().repostTimestamps,
          ...snap.myRepostTimestamps,
        };
        useAppStore.getState().setCommunityRemote({
          likedPostIds: snap.myLikes,
          repostedPostIds: snap.myReposts,
          repostTimestamps: mergedTimestamps,
          savedPostIds: snap.mySaves,
          ...(snap.myCommentLikes ? { likedCommentIds: snap.myCommentLikes } : {}),
        });
      }
    },
    []
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    const snap = await loadSnapshot(userId);
    applySnapshot(snap);
    setLoading(false);
  }, [userId, applySnapshot]);

  useEffect(() => {
    let cancelled = false;
    // The screen starts from the kept copy (see the useState calls above); load a fresh one unless that
    // copy is for this account and was loaded moments ago.
    const kept = cachedFeed && cachedFeed.userId === userId ? cachedFeed : null;
    if (kept && userId === firstUserId.current && Date.now() - kept.at < FRESH_MS) return;
    void loadSnapshot(userId).then((snap) => {
      if (!cancelled) applySnapshot(snap);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, applySnapshot]);

  const getCommentsForPost = useCallback(
    (postId: string): PostComment[] => {
      const deletedSet = new Set(deletedCommentIds);
      const merged = new Map<string, PostComment>();
      const post = userPosts.find((item) => item.id === postId)
        ?? remotePosts.find((item) => item.id === postId)
        ?? SEEDED_COMMUNITY_POSTS.find((item) => item.id === postId);
      const viewingOwnPost = normalizeUsername(post?.authorUsername ?? '') === normalizeUsername(ownerUsername);
      for (const c of SEEDED_POST_COMMENTS[postId] ?? []) merged.set(c.id, c);
      for (const c of remoteComments[postId] ?? []) merged.set(c.id, c);
      for (const c of userComments[postId] ?? []) merged.set(c.id, c);
      return [...merged.values()]
        .filter((c) =>
          !deletedSet.has(c.id)
          && (!c.parentCommentId || !deletedSet.has(c.parentCommentId))
          && !blockedCommentAuthors.has(normalizeUsername(c.authorUsername))
          && !(viewingOwnPost && restrictedCommentAuthors.has(normalizeUsername(c.authorUsername)))
        )
        .map((c) => {
          const localLiked = likedCommentIds.includes(c.id) ? 1 : 0;
          return {
            ...c,
            // Your own photo comes from the app state, so a new one shows at once.
            authorAvatarUrl:
              normalizeUsername(c.authorUsername) === normalizeUsername(ownerUsername)
                ? ownerAvatar
                : c.authorAvatarUrl ?? getSeedAvatarUrl(c.authorUsername),
            likesCount: (commentLikeCounts[c.id] ?? c.likesCount ?? 0) + localLiked,
          };
        })
        .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    },
    [
      remoteComments,
      userComments,
      deletedCommentIds,
      likedCommentIds,
      commentLikeCounts,
      ownerUsername,
      ownerAvatar,
      userPosts,
      remotePosts,
      blockedCommentAuthors,
      restrictedCommentAuthors,
    ]
  );

  const basePosts = useMemo<CommunityPost[]>(() => {
    const byId = new Map<string, CommunityPost>();
    for (const p of SEEDED_COMMUNITY_POSTS) {
      byId.set(p.id, p);
    }
    for (const p of remotePosts) {
      byId.set(p.id, p);
    }
    for (const p of userPosts) {
      if (!byId.has(p.id)) byId.set(p.id, p);
    }

    return [...byId.values()].map((p) => {
      const isRemoteBacked = remotePosts.some((r) => r.id === p.id);
      // Posts loaded from the database already include other people's counts.
      const otherLikes = isRemoteBacked ? 0 : (likeDeltas[p.id] ?? 0);
      const otherReposts = isRemoteBacked ? 0 : (repostDeltas[p.id] ?? 0);
      const pollOptions = p.pollOptions
        ? p.pollOptions.map((opt) => ({
            ...opt,
            votes:
              opt.votes
              + (isRemoteBacked ? 0 : (pollDeltas[p.id]?.[opt.id] ?? 0))
              + (userPollVotes[p.id] === opt.id ? 1 : 0),
          }))
        : p.pollOptions;
      return {
        ...p,
        pollOptions,
        authorAvatarUrl:
          normalizeUsername(p.authorUsername) === normalizeUsername(ownerUsername)
            ? ownerAvatar
            : p.authorAvatarUrl ?? getSeedAvatarUrl(p.authorUsername),
        likesCount: p.likesCount + otherLikes + (likedPostIds.includes(p.id) ? 1 : 0),
        repostsCount: p.repostsCount + otherReposts + (repostedPostIds.includes(p.id) ? 1 : 0),
        commentsCount: getCommentsForPost(p.id).length,
      };
    });
  }, [remotePosts, userPosts, likedPostIds, repostedPostIds, likeDeltas, repostDeltas, userPollVotes, pollDeltas, ownerUsername, ownerAvatar, getCommentsForPost]);

  const posts = useMemo<CommunityPost[]>(() => {
    // Surface reposted posts nicely with an attribution header if the user reposted another post
    const enriched: CommunityPost[] = basePosts.map((p) => {
      if (repostedPostIds.includes(p.id) && normalizeUsername(p.authorUsername) !== normalizeUsername(ownerUsername)) {
        return { ...p, repostedByUsername: normalizeUsername(ownerUsername), repostedByName: useAppStore.getState().fullName || ownerUsername };
      }
      return p;
    });

    return enriched
      .filter((post) => !blockedUsernames.includes(normalizeUsername(post.authorUsername)))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [basePosts, repostedPostIds, ownerUsername, blockedUsernames]);

  const getPostsForUser = useCallback(
    (rawUsername: string, displayName?: string): CommunityPost[] => {
      const target = normalizeUsername(rawUsername);
      if (!target || blockedUsernames.includes(target)) return [];
      const me = normalizeUsername(ownerUsername);
      const byId = new Map(basePosts.map((p) => [p.id, p]));
      const items: { post: CommunityPost; sortAt: number }[] = [];
      const authoredIds = new Set<string>();

      for (const p of basePosts) {
        if (normalizeUsername(p.authorUsername) === target) {
          authoredIds.add(p.id);
          items.push({
            post: { ...p, repostedByUsername: null, repostedByName: null },
            sortAt: Date.parse(p.createdAt) || 0,
          });
        }
      }

      const repostEntries =
        target === me
          ? repostedPostIds.map((postId) => ({
              postId,
              createdAt: repostTimestamps[postId] ?? byId.get(postId)?.createdAt ?? new Date(0).toISOString(),
            }))
          : [...(repostsByUser[target] ?? []), ...(SEEDED_USER_REPOSTS[target] ?? [])];

      const seenReposts = new Set<string>();
      for (const entry of repostEntries) {
        if (authoredIds.has(entry.postId) || seenReposts.has(entry.postId)) continue;
        const orig = byId.get(entry.postId);
        if (!orig) continue;
        if (blockedUsernames.includes(normalizeUsername(orig.authorUsername))) continue;
        seenReposts.add(entry.postId);
        items.push({
          post: {
            ...orig,
            repostedByUsername: target,
            repostedByName: displayName || target,
          },
          sortAt: Date.parse(entry.createdAt) || Date.parse(orig.createdAt) || 0,
        });
      }

      items.sort((a, b) => b.sortAt - a.sortAt);
      return items.map((i) => i.post);
    },
    [basePosts, ownerUsername, repostedPostIds, repostTimestamps, repostsByUser, blockedUsernames]
  );

  return {
    posts,
    loading,
    refresh,
    likedPostIds,
    repostedPostIds,
    savedPostIds,
    likedCommentIds,
    userPollVotes,
    getCommentsForPost,
    getPostsForUser,
  };
}

/** Publishes a new post or poll (image optional) with automatic #hashtag & @mention extraction + DB persistence. */
export async function createCommunityPost(
  payload: { content: string; imageUrl?: string | null; interests?: string[]; pollOptions?: string[] },
  ownerProfile: PublicTravelerProfile,
  session: Session | null
): Promise<CommunityPost | null> {
  const cleanContent = payload.content.trim();
  if (!cleanContent) return null;

  // A poll needs at least two non-empty choices; anything less is published as a plain post.
  const pollTexts = (payload.pollOptions ?? []).map((text) => text.trim()).filter(Boolean);
  const pollOptions: PollOption[] | null =
    pollTexts.length >= 2
      ? pollTexts.map((text, idx) => ({ id: `o${idx + 1}`, text, votes: 0 }))
      : null;

  const { hashtags, mentions } = extractHashtagsAndMentions(cleanContent);
  const id = makeLocalId('post');
  const now = new Date().toISOString();
  const store = useAppStore.getState();

  const localPost: CommunityPost = {
    id,
    authorId: session?.user.id,
    authorUsername: ownerProfile.username,
    authorName: ownerProfile.fullName,
    authorIsPrivate: store.isPrivate,
    authorAvatarUrl: ownerProfile.avatarUrl,
    content: cleanContent,
    imageUrl: payload.imageUrl || null,
    pollOptions,
    hashtags,
    mentions,
    interests: payload.interests ?? [],
    likesCount: 0,
    commentsCount: 0,
    repostsCount: 0,
    createdAt: now,
  };

  store.addUserPost(localPost);

  if (supabase && session?.user.id) {
    try {
      const { error } = await supabase.from('community_posts').insert({
        id,
        author_id: session.user.id,
        author_username: ownerProfile.username,
        author_name: ownerProfile.fullName,
        author_is_private: store.isPrivate,
        content: cleanContent,
        image_url: payload.imageUrl || null,
        poll_options: pollOptions?.map((o) => ({ id: o.id, text: o.text })) ?? null,
        hashtags,
        mentions,
        interests: payload.interests ?? [],
      });
      if (!error && mentions.length > 0) {
        // Notify real mentioned users
        for (const m of mentions) {
          const target = await fetchPublicProfileByUsername(m, ownerProfile);
          if (target?.id && target.id !== session.user.id) {
            await supabase.from('user_notifications').insert({
              recipient_id: target.id,
              actor_id: session.user.id,
              actor_username: ownerProfile.username,
              actor_name: ownerProfile.fullName,
              kind: 'post_mention',
              post_id: id,
              preview: cleanContent.slice(0, 80),
            });
          }
        }
      }
    } catch {
      // keep local post optimistically
    }
  }

  return localPost;
}

export async function toggleLikePost(post: CommunityPost, session: Session | null): Promise<boolean> {
  const store = useAppStore.getState();
  const next = store.toggleLikedPostId(post.id);
  if (supabase && session?.user.id && UUID_RE.test(post.id)) {
    try {
      if (next) {
        await supabase.from('post_likes').upsert(
          { post_id: post.id, user_id: session.user.id, username: store.username },
          { onConflict: 'post_id,user_id' }
        );
      } else {
        await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', session.user.id);
      }
    } catch {
      // keep optimistic toggle
    }
  }
  return next;
}

/** Locks in the chosen poll answer (one vote) and stores it on the server when possible. */
export async function voteOnPoll(
  post: CommunityPost,
  optionId: string,
  session: Session | null
): Promise<void> {
  const store = useAppStore.getState();
  if (store.userPollVotes[post.id]) return; // already voted
  const options = post.pollOptions ?? [];
  if (!options.some((o) => o.id === optionId)) return;

  store.setPollVote(post.id, optionId);

  if (supabase && session?.user.id && UUID_RE.test(post.id)) {
    try {
      await supabase.from('post_poll_votes').upsert(
        { post_id: post.id, option_id: optionId, user_id: session.user.id, username: store.username },
        { onConflict: 'post_id,user_id' }
      );
    } catch {
      // keep the optimistic vote
    }
  }
}

export async function toggleRepostPost(post: CommunityPost, session: Session | null): Promise<boolean> {
  const store = useAppStore.getState();
  const next = store.toggleRepostedPostId(post.id);
  if (supabase && session?.user.id && UUID_RE.test(post.id)) {
    try {
      if (next) {
        await supabase.from('post_reposts').upsert(
          { post_id: post.id, user_id: session.user.id, username: store.username },
          { onConflict: 'post_id,user_id' }
        );
      } else {
        await supabase.from('post_reposts').delete().eq('post_id', post.id).eq('user_id', session.user.id);
      }
    } catch {
      // keep optimistic toggle
    }
  }
  return next;
}

export async function toggleSavePost(post: CommunityPost, session: Session | null): Promise<boolean> {
  const store = useAppStore.getState();
  const next = store.toggleSavedPostId(post.id);
  if (supabase && session?.user.id && UUID_RE.test(post.id)) {
    try {
      if (next) {
        await supabase.from('post_saves').upsert(
          { post_id: post.id, user_id: session.user.id },
          { onConflict: 'post_id,user_id' }
        );
      } else {
        await supabase.from('post_saves').delete().eq('post_id', post.id).eq('user_id', session.user.id);
      }
    } catch {
      // keep optimistic toggle
    }
  }
  return next;
}

export async function addPostComment(
  post: CommunityPost,
  content: string,
  ownerProfile: PublicTravelerProfile,
  session: Session | null,
  parentCommentId?: string | null
): Promise<PostComment | null> {
  const clean = content.trim();
  if (!clean) return null;
  const { mentions } = extractHashtagsAndMentions(clean);
  const id = makeLocalId('comment');
  const comment: PostComment = {
    id,
    postId: post.id,
    authorId: session?.user.id,
    authorUsername: ownerProfile.username,
    authorName: ownerProfile.fullName,
    content: clean,
    mentions,
    parentCommentId: parentCommentId ?? null,
    likesCount: 0,
    createdAt: new Date().toISOString(),
  };

  useAppStore.getState().appendPostComment(post.id, comment);

  if (supabase && session?.user.id && UUID_RE.test(post.id)) {
    try {
      await supabase.from('post_comments').insert({
        id,
        post_id: post.id,
        author_id: session.user.id,
        author_username: ownerProfile.username,
        author_name: ownerProfile.fullName,
        content: clean,
        mentions,
        ...(parentCommentId && UUID_RE.test(parentCommentId) ? { parent_comment_id: parentCommentId } : {}),
      });
    } catch {
      // keep local comment
    }
  }
  return comment;
}

export async function toggleLikeComment(comment: PostComment, session: Session | null): Promise<boolean> {
  const store = useAppStore.getState();
  const next = store.toggleLikedCommentId(comment.id);
  if (supabase && session?.user.id && UUID_RE.test(comment.id)) {
    try {
      if (next) {
        await supabase.from('comment_likes').upsert(
          { comment_id: comment.id, user_id: session.user.id },
          { onConflict: 'comment_id,user_id' }
        );
      } else {
        await supabase.from('comment_likes').delete().eq('comment_id', comment.id).eq('user_id', session.user.id);
      }
    } catch {
      // keep optimistic toggle
    }
  }
  return next;
}

export async function deletePostComment(
  post: CommunityPost,
  comment: PostComment,
  session: Session | null
): Promise<void> {
  useAppStore.getState().deletePostCommentLocal(post.id, comment.id);
  if (supabase && session?.user.id && UUID_RE.test(comment.id)) {
    try {
      await supabase.from('post_comments').delete().eq('id', comment.id);
    } catch {
      // keep optimistic local delete
    }
  }
}

async function fetchDmSnapshot(userId: string | undefined): Promise<DirectMessage[] | null> {
  if (!supabase || !userId) return null;
  try {
    const { data, error } = await supabase
      .from('direct_messages')
      .select('*')
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order('created_at', { ascending: true })
      .limit(500);
    if (error || !Array.isArray(data)) return null;
    return (data as DbDmRow[]).map((r) => ({
      id: r.id,
      senderUsername: r.sender_username,
      recipientId: r.recipient_id ?? undefined,
      recipientUsername: r.recipient_username,
      content: r.content,
      sharedPostId: r.shared_post_id,
      isRead: r.is_read,
      createdAt: r.created_at,
    }));
  } catch {
    return null;
  }
}

/** Loads direct messages from Supabase + merges local messages cleanly. */
export function useDirectMessages(session: Session | null) {
  const userId = session?.user.id;
  const localMessages = useAppStore((s) => (userId ? s.directMessages : NONE));
  const ownerUsername = useAppStore((s) => normalizeUsername(s.username));
  const blockedUsernames = useAppStore((s) => s.blockedUsernames);
  const restrictedUsernames = useAppStore((s) => s.restrictedUsernames);
  const [remoteMessages, setRemoteMessages] = useState<DirectMessage[]>([]);

  const refresh = useCallback(async () => {
    const rows = await fetchDmSnapshot(userId);
    if (rows) setRemoteMessages(rows);
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    void fetchDmSnapshot(userId).then((rows) => {
      if (!cancelled && rows) setRemoteMessages(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const messages = useMemo(() => {
    const map = new Map<string, DirectMessage>();
    for (const m of userId ? remoteMessages : NONE) map.set(m.id, m);
    for (const m of localMessages) {
      if (!map.has(m.id)) map.set(m.id, m);
    }
    return [...map.values()]
      .filter((message) =>
        !blockedUsernames.includes(normalizeUsername(message.senderUsername))
        && !blockedUsernames.includes(normalizeUsername(message.recipientUsername))
        && (
          normalizeUsername(message.recipientUsername) !== ownerUsername
          || !restrictedUsernames.includes(normalizeUsername(message.senderUsername))
        )
      )
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  }, [userId, remoteMessages, localMessages, ownerUsername, blockedUsernames, restrictedUsernames]);

  const unreadCount = useMemo(
    () =>
      messages.filter(
        (m) => !m.isRead && normalizeUsername(m.recipientUsername) === ownerUsername
      ).length,
    [messages, ownerUsername]
  );

  return { messages, unreadCount, refresh };
}

export async function sendDirectMessage(
  payload: { recipient: PublicTravelerProfile; content: string; sharedPost?: CommunityPost | null },
  ownerProfile: PublicTravelerProfile,
  session: Session | null
): Promise<DirectMessage | null> {
  const clean = payload.content.trim();
  if (!clean && !payload.sharedPost) return null;
  if (useAppStore.getState().blockedUsernames.includes(normalizeUsername(payload.recipient.username))) return null;

  const id = makeLocalId('dm');
  const msg: DirectMessage = {
    id,
    senderUsername: ownerProfile.username,
    recipientUsername: payload.recipient.username,
    recipientId: payload.recipient.id,
    content: clean,
    sharedPostId: payload.sharedPost?.id ?? null,
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  useAppStore.getState().appendDirectMessage(msg);

  if (supabase && session?.user.id) {
    try {
      const validPostId =
        payload.sharedPost && UUID_RE.test(payload.sharedPost.id) ? payload.sharedPost.id : null;
      await supabase.from('direct_messages').insert({
        id,
        sender_id: session.user.id,
        sender_username: ownerProfile.username,
        recipient_id: payload.recipient.id ?? null,
        recipient_username: payload.recipient.username,
        content: clean,
        shared_post_id: validPostId,
      });

      if (payload.sharedPost && payload.recipient.id && payload.recipient.id !== session.user.id) {
        await supabase.from('user_notifications').insert({
          recipient_id: payload.recipient.id,
          actor_id: session.user.id,
          actor_username: ownerProfile.username,
          actor_name: ownerProfile.fullName,
          kind: 'post_share',
          post_id: validPostId,
          preview: payload.sharedPost.content.slice(0, 80),
        });
      }
    } catch {
      // keep optimistic local DM
    }
  }

  return msg;
}

export async function markDmThreadRead(partnerUsername: string, session: Session | null): Promise<void> {
  const clean = normalizeUsername(partnerUsername);
  useAppStore.getState().markDmThreadRead(clean);
  if (supabase && session?.user.id) {
    try {
      await supabase
        .from('direct_messages')
        .update({ is_read: true })
        .eq('recipient_id', session.user.id)
        .eq('sender_username', clean)
        .eq('is_read', false);
    } catch {
      // ignore if table not migrated yet
    }
  }
}

async function fetchNotificationsSnapshot(userId: string | undefined): Promise<CommunityNotification[] | null> {
  if (!supabase || !userId) return null;
  try {
    const { data, error } = await supabase
      .from('user_notifications')
      .select('*')
      .eq('recipient_id', userId)
      .order('created_at', { ascending: false })
      .limit(80);
    if (error || !Array.isArray(data)) return null;
    return (data as DbNotifRow[]).map((r) => ({
      id: r.id,
      actorUsername: r.actor_username,
      actorName: r.actor_name,
      kind: r.kind,
      postId: r.post_id,
      preview: r.preview ?? '',
      isRead: r.is_read,
      createdAt: r.created_at,
    }));
  } catch {
    return null;
  }
}

/** Loads post notifications (likes, comments, reposts, mentions, shares, follow requests) from Supabase + store. */
export function useCommunityNotifications(session: Session | null) {
  const userId = session?.user.id;
  const incomingRequests = useAppStore((s) => s.incomingRequests);
  const localNotifs = useAppStore((s) => (userId ? s.communityNotifs : NONE));
  const readIds = useAppStore((s) => s.readCommunityNotifIds);
  const [remoteNotifs, setRemoteNotifs] = useState<CommunityNotification[]>([]);

  const refresh = useCallback(async () => {
    const rows = await fetchNotificationsSnapshot(userId);
    if (rows) setRemoteNotifs(rows);
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    void fetchNotificationsSnapshot(userId).then((rows) => {
      if (!cancelled && rows) setRemoteNotifs(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const notifications = useMemo(() => {
    const map = new Map<string, CommunityNotification>();
    for (const n of userId ? remoteNotifs : NONE) {
      map.set(n.id, { ...n, isRead: n.isRead || readIds.includes(n.id) });
    }
    for (const n of localNotifs) {
      if (!map.has(n.id)) map.set(n.id, { ...n, isRead: n.isRead || readIds.includes(n.id) });
    }
    return [...map.values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [userId, remoteNotifs, localNotifs, readIds]);

  const unreadCount = useMemo(
    () => incomingRequests.length + notifications.filter((n) => !n.isRead && n.kind !== 'follow_request').length,
    [incomingRequests.length, notifications]
  );

  const markAllRead = useCallback(async () => {
    const allIds = notifications.map((n) => n.id);
    useAppStore.getState().markAllCommunityNotifsRead(allIds);
    setRemoteNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (supabase && userId) {
      try {
        await supabase
          .from('user_notifications')
          .update({ is_read: true })
          .eq('recipient_id', userId)
          .eq('is_read', false);
      } catch {
        // ignore
      }
    }
  }, [notifications, userId]);

  return {
    incomingRequests,
    notifications,
    unreadCount,
    markAllRead,
    refresh,
  };
}
