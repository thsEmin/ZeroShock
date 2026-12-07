// Following, private accounts and follow requests (TikTok-style: two people who follow each other are friends).
// The server is the source of truth for real accounts; the bundled community travelers only exist on the device.
import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import type { PublicTravelerProfile } from '../data/badges';
import { COMMUNITY_TRAVELERS } from '../data/community';
import { useAppStore } from '../state/useAppStore';
import { normalizeUsername } from './publicProfileSync';
import { supabase } from './supabase';

const COMMUNITY = new Set(COMMUNITY_TRAVELERS.map((t) => t.username));

type ProfileRow = {
  id: string;
  username: string;
  full_name: string;
  bio: string;
  avatar_url: string | null;
  is_private?: boolean;
};

const toProfile = (r: ProfileRow): PublicTravelerProfile => ({
  id: r.id,
  username: r.username,
  fullName: r.full_name || r.username,
  bio: r.bio || '',
  interests: [],
  bannerColor: 'ocean',
  avatarUrl: r.avatar_url,
  showTravelHistory: false,
  travelHistory: [],
  unlockedBadges: [],
  followersCount: 0,
  followingCount: 0,
  isPrivate: r.is_private === true,
});

async function profilesByIds(ids: string[]): Promise<ProfileRow[]> {
  if (!supabase || ids.length === 0) return [];
  const { data, error } = await supabase
    .from('public_profiles')
    .select('id, username, full_name, bio, avatar_url, is_private')
    .in('id', ids);
  if (error) throw error;
  return (data ?? []) as ProfileRow[];
}

/** Loads this account's username, privacy, follows and requests from the server into the store. */
export async function refreshSocial(userId: string): Promise<void> {
  if (!supabase) return;
  const db = supabase;
  const photoBefore = useAppStore.getState().avatarUri;
  const [me, following, followers, outgoing, incoming, actions] = await Promise.all([
    db.from('public_profiles').select('username, is_private, username_chosen, avatar_url').eq('id', userId).maybeSingle(),
    db.from('user_follows').select('following_id').eq('follower_id', userId).limit(1000),
    db.from('user_follows').select('follower_id').eq('following_id', userId).limit(1000),
    db.from('follow_requests').select('target_id').eq('requester_id', userId).limit(500),
    db.from('follow_requests').select('requester_id, created_at').eq('target_id', userId).order('created_at', { ascending: false }).limit(200),
    db.from('profile_actions').select('target_username, action_kind').eq('actor_id', userId),
  ]);
  const failed = [me, following, followers, outgoing, incoming].find((r) => r.error);
  if (failed?.error) throw failed.error;

  const ids = (rows: unknown[] | null, col: string) => (rows ?? []).map((r) => String((r as Record<string, unknown>)[col]));
  const [followingP, followersP, outgoingP, incomingP] = await Promise.all([
    profilesByIds(ids(following.data, 'following_id')),
    profilesByIds(ids(followers.data, 'follower_id')),
    profilesByIds(ids(outgoing.data, 'target_id')),
    profilesByIds(ids(incoming.data, 'requester_id')),
  ]);
  const incomingOrder = ids(incoming.data, 'requester_id');

  const store = useAppStore.getState();
  // Community travelers followed on this device stay; real accounts come from the server.
  const localCommunity = store.followingUsernames.filter((u) => COMMUNITY.has(u));
  const row = me.data as { username: string; is_private: boolean; username_chosen: boolean; avatar_url: string | null } | null;
  store.setSocial({
    ...(row ? { username: row.username, isPrivate: row.is_private, usernameChosen: row.username_chosen } : {}),
    followingUsernames: [...new Set([...localCommunity, ...followingP.map((p) => p.username)])],
    followerUsernames: followersP.map((p) => p.username),
    requestedUsernames: outgoingP.map((p) => p.username),
    ...(actions.error ? {} : {
      blockedUsernames: ((actions.data ?? []) as { target_username: string; action_kind: string }[])
        .filter((a) => a.action_kind === 'block')
        .map((a) => a.target_username),
      restrictedUsernames: ((actions.data ?? []) as { target_username: string; action_kind: string }[])
        .filter((a) => a.action_kind === 'restrict')
        .map((a) => a.target_username),
    }),
    incomingRequests: incomingOrder
      .map((id) => incomingP.find((p) => p.id === id))
      .filter((p): p is ProfileRow => !!p)
      .map(toProfile),
  });
  // Skipped when the photo was changed while this was loading.
  if (row && useAppStore.getState().avatarUri === photoBefore) await syncPhoto(userId, row.avatar_url);
}

/** The account's photo wins. A photo that only ever existed on this device is uploaded instead of lost. */
async function syncPhoto(userId: string, remote: string | null) {
  const store = useAppStore.getState();
  if (!remote && store.avatarUri && !store.avatarSynced) {
    const { error } = await supabase!.from('public_profiles').update({ avatar_url: store.avatarUri }).eq('id', userId);
    if (!error) store.setSocial({ avatarSynced: true });
    return;
  }
  store.setSocial({ avatarUri: remote, avatarSynced: true });
}

/** Keeps follows and requests in step with the server while signed in (and on return to the app). */
export function useSocialSync(session: Session | null) {
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      useAppStore.getState().setSocial({
        usernameChosen: null,
        followerUsernames: [],
        requestedUsernames: [],
        incomingRequests: [],
        blockedUsernames: [],
        restrictedUsernames: [],
      });
      return;
    }
    const load = () => refreshSocial(userId).catch((e) => console.warn('Follows not loaded:', e?.message ?? e));
    void load();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void load(); });
    return () => sub.remove();
  }, [userId]);
}

/** Persists a block/restrict action and updates the local view immediately. */
export async function setProfileAction(
  target: PublicTravelerProfile,
  kind: ProfileActionKind,
  enabled: boolean,
  session: Session | null,
): Promise<boolean> {
  const userId = session?.user.id;
  const username = normalizeUsername(target.username);
  if (!userId || !supabase || !username || username === normalizeUsername(useAppStore.getState().username)) return false;

  const store = useAppStore.getState();
  const field = kind === 'block' ? 'blockedUsernames' : 'restrictedUsernames';
  const before = store[field];
  const next = enabled
    ? [...new Set([...before, username])]
    : before.filter((name) => name !== username);
  store.setSocial({ [field]: next });

  try {
    if (enabled) {
      const { error } = await supabase.from('profile_actions').insert(
        { actor_id: userId, target_username: username, action_kind: kind },
      );
      if (error && error.code !== '23505') throw error;
    } else {
      const { error } = await supabase
        .from('profile_actions')
        .delete()
        .eq('actor_id', userId)
        .eq('target_username', username)
        .eq('action_kind', kind);
      if (error) throw error;
    }
  } catch {
    store.setSocial({ [field]: before });
    return false;
  }

  if (kind === 'block' && enabled) {
    store.setSocial({
      followingUsernames: store.followingUsernames.filter((name) => name !== username),
      requestedUsernames: store.requestedUsernames.filter((name) => name !== username),
    });
    if (target.id) {
      await Promise.all([
        supabase.from('user_follows').delete().eq('follower_id', userId).eq('following_id', target.id),
        supabase.from('user_follows').delete().eq('follower_id', target.id).eq('following_id', userId),
        supabase.from('follow_requests').delete().eq('requester_id', userId).eq('target_id', target.id),
        supabase.from('follow_requests').delete().eq('requester_id', target.id).eq('target_id', userId),
      ]);
    }
    void refreshSocial(userId).catch(() => {});
  }

  return true;
}

/** Sends a private moderation report with the selected reason. */
export async function reportProfile(
  target: PublicTravelerProfile,
  reason: 'spam' | 'harassment' | 'impersonation' | 'inappropriate' | 'other',
  session: Session | null,
): Promise<boolean> {
  const userId = session?.user.id;
  if (!supabase || !userId || !target.username) return false;
  try {
    const { error } = await supabase.from('profile_reports').insert({
      reporter_id: userId,
      target_username: normalizeUsername(target.username),
      reason,
    });
    return !error;
  } catch {
    return false;
  }
}

export type Relationship = 'self' | 'follow' | 'followBack' | 'requested' | 'following' | 'friends';
export type ProfileActionKind = 'block' | 'restrict';

/** How the signed-in person relates to `username`. */
export function relationshipFrom(
  s: Pick<ReturnType<typeof useAppStore.getState>, 'username' | 'followingUsernames' | 'followerUsernames' | 'requestedUsernames'>,
  rawUsername: string,
): Relationship {
  const u = normalizeUsername(rawUsername);
  if (u === normalizeUsername(s.username)) return 'self';
  const iFollow = s.followingUsernames.includes(u);
  const theyFollow = s.followerUsernames.includes(u);
  if (iFollow && theyFollow) return 'friends';
  if (iFollow) return 'following';
  if (s.requestedUsernames.includes(u)) return 'requested';
  return theyFollow ? 'followBack' : 'follow';
}

/**
 * The Follow button: follows or unfollows; for a private account it sends or cancels a request.
 * Updates the screen at once, then the server; on a server error the screen is put back.
 */
export async function toggleFollowTraveler(target: PublicTravelerProfile, session: Session | null): Promise<void> {
  const store = useAppStore.getState();
  const u = normalizeUsername(target.username);
  if (!u || u === normalizeUsername(store.username) || store.blockedUsernames.includes(u)) return;
  const iFollow = store.followingUsernames.includes(u);
  const requested = store.requestedUsernames.includes(u);
  const real = !!target.id;
  const userId = session?.user.id;
  if (!userId) return; // guests must sign in to follow

  // Private account, not followed yet: send/cancel follow request instead of direct follow.
  if (target.isPrivate && !iFollow) {
    if (!real || !supabase || !userId) {
      const before = store.requestedUsernames;
      store.setSocial({ requestedUsernames: requested ? before.filter((x) => x !== u) : [...before, u] });
      return;
    }
    const before = store.requestedUsernames;
    store.setSocial({ requestedUsernames: requested ? before.filter((x) => x !== u) : [...before, u] });
    const { error } = requested
      ? await supabase.from('follow_requests').delete().eq('requester_id', userId).eq('target_id', target.id!)
      : await supabase.from('follow_requests').insert({ requester_id: userId, target_id: target.id });
    if (error && error.code !== '23505') {
      store.setSocial({ requestedUsernames: before });
      void refreshSocial(userId).catch(() => {});
    }
    return;
  }

  const before = store.followingUsernames;
  store.setSocial({ followingUsernames: iFollow ? before.filter((x) => x !== u) : [...before, u] });
  if (!real || !supabase || !userId) return; // community traveler or guest: stays on this device

  const { error } = iFollow
    ? await supabase.from('user_follows').delete().eq('follower_id', userId).eq('following_id', target.id!)
    : await supabase.from('user_follows').upsert({ follower_id: userId, following_id: target.id }, { onConflict: 'follower_id,following_id' });
  if (error) {
    // For example the account turned private a moment ago: show the real state.
    store.setSocial({ followingUsernames: before });
    void refreshSocial(userId).catch(() => {});
  }
}

/** Accepts or declines someone asking to follow this private account. */
export async function answerFollowRequest(requester: PublicTravelerProfile, accept: boolean, session: Session | null): Promise<boolean> {
  const userId = session?.user.id;
  if (!supabase || !userId || !requester.id) return false;
  const store = useAppStore.getState();
  const before = store.incomingRequests;
  store.setSocial({
    incomingRequests: before.filter((r) => r.id !== requester.id),
    ...(accept ? { followerUsernames: [...new Set([...store.followerUsernames, requester.username])] } : {}),
  });
  const { error } = accept
    ? await supabase.rpc('accept_follow_request', { p_requester: requester.id })
    : await supabase.from('follow_requests').delete().eq('requester_id', requester.id).eq('target_id', userId);
  if (error) {
    store.setSocial({ incomingRequests: before });
    void refreshSocial(userId).catch(() => {});
    return false;
  }
  return true;
}

/** Turns the private account setting on or off. Going public lets everyone waiting in (done by the server). */
export async function setAccountPrivate(isPrivate: boolean, session: Session | null): Promise<boolean> {
  const store = useAppStore.getState();
  const userId = session?.user.id;
  const before = store.isPrivate;
  store.setSocial({ isPrivate });
  if (!supabase || !userId) return true;
  const { error } = await supabase.from('public_profiles').update({ is_private: isPrivate }).eq('id', userId);
  if (error) {
    store.setSocial({ isPrivate: before });
    return false;
  }
  if (!isPrivate) void refreshSocial(userId).catch(() => {});
  return true;
}

/** Saves the username a signed-in person picked (sign-up or the "choose your username" step). */
export async function chooseUsername(raw: string, session: Session | null): Promise<'ok' | 'taken' | 'failed'> {
  const u = normalizeUsername(raw);
  const userId = session?.user.id;
  if (!supabase || !userId) return 'failed';
  const { error } = await supabase.from('public_profiles').update({ username: u, username_chosen: true }).eq('id', userId);
  if (error) return error.code === '23505' ? 'taken' : 'failed';
  useAppStore.getState().setSocial({ username: u, usernameChosen: true });
  return 'ok';
}
