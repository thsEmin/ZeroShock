import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  evaluateAllBadges,
  type BadgeId,
  type PublicTravelerProfile,
  type TravelStamp,
} from '../data/badges';
import {
  COMMUNITY_TRAVELERS,
  SEEDED_FOLLOW_EDGES,
} from '../data/community';
import { useAppStore, type BannerColor } from '../state/useAppStore';
import { supabase } from './supabase';

const COMMUNITY_BY_USERNAME = new Map<string, PublicTravelerProfile>(
  COMMUNITY_TRAVELERS.map((t) => [t.username, t])
);

const SEEDED_FOLLOWERS_BY_USER = new Map<string, string[]>();
for (const [follower, targets] of Object.entries(SEEDED_FOLLOW_EDGES)) {
  for (const target of targets) {
    const existing = SEEDED_FOLLOWERS_BY_USER.get(target);
    if (existing) existing.push(follower);
    else SEEDED_FOLLOWERS_BY_USER.set(target, [follower]);
  }
}

export const USERNAME_RE = /^[a-z0-9_.]{3,24}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_RE.test(normalizeUsername(raw));
}

type DbPublicProfile = {
  id: string;
  username: string;
  full_name: string;
  bio: string;
  interests: string[];
  avatar_url: string | null;
  banner_color: BannerColor;
  show_travel_history: boolean;
  travel_history: TravelStamp[];
  unlocked_badges: string[];
};

function mapDbRow(row: DbPublicProfile, followersCount = 0, followingCount = 0): PublicTravelerProfile {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name || row.username,
    bio: row.bio || '',
    interests: Array.isArray(row.interests) ? row.interests : [],
    bannerColor: row.banner_color || 'ocean',
    avatarUrl: row.avatar_url,
    showTravelHistory: row.show_travel_history !== false,
    travelHistory: Array.isArray(row.travel_history) ? row.travel_history : [],
    unlockedBadges: (Array.isArray(row.unlocked_badges) ? row.unlocked_badges : []) as BadgeId[],
    followersCount,
    followingCount,
  };
}

/** Evaluates all badges for the signed-in / guest owner from live store activity. */
export function useOwnerBadges() {
  const saved = useAppStore((s) => s.saved);
  const travelHistory = useAppStore((s) => s.travelHistory);
  const following = useAppStore((s) => s.followingUsernames);
  const username = useAppStore((s) => s.username);
  const bio = useAppStore((s) => s.bio);
  const interests = useAppStore((s) => s.interests);
  const trip = useAppStore((s) => s.trip);
  const flags = useAppStore((s) => s.activityFlags);

  return useMemo(
    () =>
      evaluateAllBadges({
        savedRestaurants: saved.restaurants.length,
        savedEvents: saved.events.length,
        savedRoutes: saved.routes.length,
        travelHistoryCount: travelHistory.length,
        followingCount: following.length,
        hasUsername: isValidUsername(username),
        bioLength: bio.trim().length,
        exploredCulture: flags.exploredCulture,
        exploredDiscoverExtra: flags.exploredDiscoverExtra,
        hasCustomDates: Boolean(trip.start && trip.end),
        interestsCount: interests.length,
      }),
    [saved, travelHistory.length, following.length, username, bio, interests.length, trip, flags]
  );
}

/** How many real accounts follow this user (0 for guests and offline). */
function useOwnerFollowersCount(userId: string | undefined): number {
  // Kept with the account it belongs to, so switching accounts never shows the previous count.
  const [loaded, setLoaded] = useState<{ userId: string; count: number } | null>(null);
  useEffect(() => {
    if (!supabase || !userId) return;
    let active = true;
    supabase
      .from('user_follows')
      .select('follower_id', { count: 'exact', head: true })
      .eq('following_id', userId)
      .then(({ count }) => { if (active && typeof count === 'number') setLoaded({ userId, count }); });
    return () => { active = false; };
  }, [userId]);
  return userId && loaded?.userId === userId ? loaded.count : 0;
}

export function useOwnerPublicProfile(session: Session | null): PublicTravelerProfile {
  const s = useAppStore();
  const evaluated = useOwnerBadges();
  const followersCount = useOwnerFollowersCount(session?.user.id);
  const sessionName =
    ((session?.user.user_metadata?.full_name as string | undefined) ||
      (session?.user.user_metadata?.name as string | undefined) ||
      '').trim();

  return useMemo(() => {
    const unlocked = evaluated.filter((e) => e.progress.unlocked).map((e) => e.badge.id);
    const fullName = s.fullName.trim() || sessionName || 'Səyyah';
    return {
      id: session?.user.id,
      username: normalizeUsername(s.username) || 'zeroshock_traveler',
      fullName,
      bio: s.bio.trim(),
      interests: s.interests,
      bannerColor: s.bannerColor,
      avatarUrl: s.avatarUri,
      showTravelHistory: s.showTravelHistory,
      travelHistory: s.travelHistory,
      unlockedBadges: unlocked,
      followersCount,
      followingCount: s.followingUsernames.length,
      isOwner: true,
    };
  }, [
    evaluated,
    s.fullName,
    sessionName,
    session?.user.id,
    s.username,
    s.bio,
    s.interests,
    s.bannerColor,
    s.avatarUri,
    s.showTravelHistory,
    s.travelHistory,
    s.followingUsernames.length,
    followersCount,
  ]);
}

export type SavePublicProfileResult =
  | { ok: true; username: string }
  | { ok: false; reason: 'invalid_username' | 'username_taken' | 'save_failed' };

/** Validates uniqueness, updates local store immediately, and persists to Supabase `public_profiles` when signed in. */
export async function saveOwnerPublicProfile(
  payload: {
    username: string;
    fullName: string;
    bio: string;
    interests: string[];
    showTravelHistory: boolean;
  },
  session: Session | null,
  unlockedBadges: BadgeId[]
): Promise<SavePublicProfileResult> {
  const username = normalizeUsername(payload.username);
  if (!isValidUsername(username)) {
    return { ok: false, reason: 'invalid_username' };
  }

  // Prevent colliding with seeded community traveler handles
  if (COMMUNITY_TRAVELERS.some((t) => t.username === username)) {
    return { ok: false, reason: 'username_taken' };
  }

  const state = useAppStore.getState();
  const fullName = payload.fullName.trim();
  const bio = payload.bio.trim().slice(0, 220);

  if (supabase && session?.user.id) {
    const db = supabase;
    try {
      const { data: conflict } = await db
        .from('public_profiles')
        .select('id')
        .eq('username', username)
        .neq('id', session.user.id)
        .maybeSingle();

      if (conflict?.id) {
        return { ok: false, reason: 'username_taken' };
      }

      const { error } = await db.from('public_profiles').upsert(
        {
          id: session.user.id,
          username,
          full_name: fullName,
          bio,
          interests: payload.interests,
          avatar_url: state.avatarUri,
          banner_color: state.bannerColor,
          show_travel_history: payload.showTravelHistory,
          travel_history: state.travelHistory,
          unlocked_badges: unlockedBadges,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

      if (error) {
        if (error.code === '23505') return { ok: false, reason: 'username_taken' };
        return { ok: false, reason: 'save_failed' };
      }
    } catch {
      return { ok: false, reason: 'save_failed' };
    }
  }

  state.setPublicIdentity({
    username,
    fullName,
    bio,
    interests: payload.interests,
    showTravelHistory: payload.showTravelHistory,
  });

  return { ok: true, username };
}

/** Syncs owner's travel history toggle, stamps, banner, and badges to `public_profiles` silently when signed in. */
export async function syncOwnerPublicExtras(session: Session | null, unlockedBadges: BadgeId[]) {
  if (!supabase || !session?.user.id) return;
  const s = useAppStore.getState();
  try {
    await supabase
      .from('public_profiles')
      .update({
        avatar_url: s.avatarUri,
        banner_color: s.bannerColor,
        show_travel_history: s.showTravelHistory,
        travel_history: s.travelHistory,
        unlocked_badges: unlockedBadges,
        updated_at: new Date().toISOString(),
      })
      .eq('id', session.user.id);
  } catch {
    // ignore if table isn't migrated yet
  }
}

/** Fetches any user's privacy-safe public profile by `@username` (checks Supabase first, then local/community). */
export async function fetchPublicProfileByUsername(
  rawUsername: string,
  ownerProfile: PublicTravelerProfile
): Promise<PublicTravelerProfile | null> {
  const clean = normalizeUsername(rawUsername);
  if (!clean) return null;
  if (clean === normalizeUsername(ownerProfile.username)) {
    return ownerProfile;
  }

  if (supabase) {
    try {
      const { data } = await supabase
        .from('public_profiles')
        .select('*')
        .eq('username', clean)
        .maybeSingle<DbPublicProfile>();
      if (data) {
        let followersQuery = supabase
          .from('user_follows')
          .select('follower_id', { count: 'exact', head: true })
          .eq('following_id', data.id);
        if (ownerProfile.id) {
          followersQuery = followersQuery.neq('follower_id', ownerProfile.id);
        }
        const [{ count: followersCount }, { count: followingCount }] = await Promise.all([
          followersQuery,
          supabase.from('user_follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', data.id),
        ]);
        return mapDbRow(data, followersCount ?? 0, followingCount ?? 0);
      }
    } catch {
      // fall back to curated/seeded community travelers cleanly
    }
  }

  const localSeeded = COMMUNITY_BY_USERNAME.get(clean);
  if (localSeeded) return localSeeded;

  if (supabase) {
    try {
      const { data } = await supabase
        .from('community_profiles')
        .select('*')
        .eq('username', clean)
        .maybeSingle<Omit<DbPublicProfile, 'id'>>();
      if (data) {
        const [{ count: followersCount }, { count: followingCount }] = await Promise.all([
          supabase.from('community_follows').select('follower_username', { count: 'exact', head: true }).eq('following_username', clean),
          supabase.from('community_follows').select('following_username', { count: 'exact', head: true }).eq('follower_username', clean),
        ]);
        return {
          ...mapDbRow({ ...data, id: '' }, followersCount ?? 0, followingCount ?? 0),
          id: undefined,
        };
      }
    } catch {
      // ignore if community_profiles table is not migrated yet
    }
  }

  return null;
}

/** Searches community travelers + live Supabase public profiles by username, full name, or bio. */
export async function searchCommunityTravelers(
  query: string,
  ownerUsername: string
): Promise<PublicTravelerProfile[]> {
  const q = query.trim().replace(/^@+/, '').toLowerCase();
  const matches = new Map<string, PublicTravelerProfile>();

  for (const t of COMMUNITY_TRAVELERS) {
    if (t.username === ownerUsername) continue;
    if (
      !q ||
      t.username.includes(q) ||
      t.fullName.toLowerCase().includes(q) ||
      t.bio.toLowerCase().includes(q)
    ) {
      matches.set(t.username, t);
    }
  }

  if (supabase) {
    try {
      let builder = supabase.from('public_profiles').select('*').limit(25);
      if (q) {
        builder = builder.or(`username.ilike.%${q}%,full_name.ilike.%${q}%`);
      }
      const { data } = await builder;
      if (Array.isArray(data)) {
        for (const row of data as DbPublicProfile[]) {
          if (row.username === ownerUsername) continue;
          matches.set(row.username, mapDbRow(row));
        }
      }
    } catch {
      // keep community list offline/unmigrated
    }
  }

  return [...matches.values()];
}

/** Follows or unfollows a traveler (updates local following list + persists to Supabase `user_follows` for real DB users). */
export async function toggleFollowTraveler(
  target: PublicTravelerProfile,
  session: Session | null
): Promise<boolean> {
  const store = useAppStore.getState();
  const clean = normalizeUsername(target.username);
  const wasFollowing = store.followingUsernames.includes(clean);
  store.toggleFollowUsername(clean);

  if (supabase && session?.user.id && target.id && target.id !== session.user.id) {
    try {
      if (wasFollowing) {
        await supabase
          .from('user_follows')
          .delete()
          .eq('follower_id', session.user.id)
          .eq('following_id', target.id);
      } else {
        await supabase
          .from('user_follows')
          .upsert({ follower_id: session.user.id, following_id: target.id }, { onConflict: 'follower_id,following_id' });
      }
    } catch {
      // keep optimistic state if offline or migration pending
    }
  }

  return !wasFollowing;
}

/** Resolves exact followers or following profiles matching displayed counts 1:1. */
export async function fetchFollowList(
  target: PublicTravelerProfile,
  kind: 'followers' | 'following',
  ownerProfile: PublicTravelerProfile,
  ownerFollowingUsernames: string[]
): Promise<PublicTravelerProfile[]> {
  const results = new Map<string, PublicTravelerProfile>();

  if (supabase && target.id) {
    try {
      const col = kind === 'followers' ? 'follower_id' : 'following_id';
      const filterCol = kind === 'followers' ? 'following_id' : 'follower_id';
      let edgeQuery = supabase
        .from('user_follows')
        .select(col)
        .eq(filterCol, target.id)
        .limit(500);
      if (kind === 'followers' && !target.isOwner && ownerProfile.id) {
        edgeQuery = edgeQuery.neq('follower_id', ownerProfile.id);
      }
      const { data: edges } = await edgeQuery;
      const ids = Array.isArray(edges)
        ? edges.map((r) => String((r as Record<string, unknown>)[col] ?? '')).filter(Boolean)
        : [];
      if (ids.length > 0) {
        const { data: profiles } = await supabase.from('public_profiles').select('*').in('id', ids);
        if (Array.isArray(profiles)) {
          for (const row of profiles as DbPublicProfile[]) {
            results.set(row.username, mapDbRow(row));
          }
        }
      }
    } catch {
      // fall through cleanly to local/community resolution
    }
  }

  if (target.isOwner) {
    if (kind === 'following') {
      for (const uname of ownerFollowingUsernames) {
        if (results.has(uname)) continue;
        const seeded = COMMUNITY_BY_USERNAME.get(uname);
        if (seeded) {
          results.set(seeded.username, seeded);
          continue;
        }
        const found = await fetchPublicProfileByUsername(uname, ownerProfile);
        if (found) results.set(found.username, found);
      }
    }
    // Followers: only the real ones loaded from `user_follows` above.
    return [...results.values()];
  }

  if (target.id) {
    if (kind === 'followers' && ownerFollowingUsernames.includes(target.username)) {
      results.set(ownerProfile.username, ownerProfile);
    }
    return [...results.values()];
  }

  // Seeded Azerbaijani community traveler: exact 1:1 graph resolution
  if (kind === 'following') {
    const edgeList = SEEDED_FOLLOW_EDGES[target.username];
    if (edgeList) {
      for (const uname of edgeList) {
        const seeded = COMMUNITY_BY_USERNAME.get(uname);
        if (seeded) results.set(seeded.username, seeded);
      }
      return [...results.values()];
    }
  } else {
    if (ownerFollowingUsernames.includes(target.username)) {
      results.set(ownerProfile.username, ownerProfile);
    }
    const followerList = SEEDED_FOLLOWERS_BY_USER.get(target.username);
    if (followerList) {
      for (const uname of followerList) {
        const seeded = COMMUNITY_BY_USERNAME.get(uname);
        if (seeded) results.set(seeded.username, seeded);
      }
      return [...results.values()];
    }
  }

  // Fallback for DB-only community_profiles rows not in local bundle
  if (supabase) {
    try {
      const col = kind === 'followers' ? 'follower_username' : 'following_username';
      const filterCol = kind === 'followers' ? 'following_username' : 'follower_username';
      const { data: edges } = await supabase
        .from('community_follows')
        .select(col)
        .eq(filterCol, target.username)
        .limit(500);
      const usernames = Array.isArray(edges)
        ? edges.map((r) => String((r as Record<string, unknown>)[col] ?? '')).filter(Boolean)
        : [];
      if (usernames.length > 0) {
        const { data: profiles } = await supabase
          .from('community_profiles')
          .select('*')
          .in('username', usernames);
        if (Array.isArray(profiles)) {
          for (const row of profiles as Omit<DbPublicProfile, 'id'>[]) {
            results.set(row.username, { ...mapDbRow({ ...row, id: '' }), id: undefined });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  return [...results.values()];
}
