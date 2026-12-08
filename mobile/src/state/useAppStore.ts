// Global app state (Zustand, persisted on the device).
// Profile and Home write here; Culture, Explore, Guide and every price pill read from here.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { Language } from '../i18n/strings';
import type { Diet } from '../data/tokyo';
import type { PublicTravelerProfile, TravelStamp } from '../data/badges';
import type {
  CommunityNotification,
  CommunityPost,
  DirectMessage,
  PostComment,
} from '../data/communityPosts';
import { findCountry } from '../data/countries';
import type { Visits } from '../data/countryBadges';

export type TravelerType = 'tourist' | 'student' | 'expat';
export type CurrencyMode = 'local_usd' | 'local_home';
export type ThemeMode = 'system' | 'light' | 'dark';
export type BannerColor = 'ocean' | 'slate' | 'sage' | 'indigo' | 'terracotta' | 'charcoal';

export type Saved = { restaurants: string[]; events: string[]; routes: string[] };
export type StoredGuideMsg = { id: string; sender: 'user' | 'guide'; body: string; createdAt: string };

interface AppState {
  hydrated: boolean;
  guest: boolean;
  onboarded: boolean;
  trip: { start: string; end: string }; // ISO dates of the active trip
  language: Language;
  themeMode: ThemeMode;
  avatarUri: string | null;
  /** The photo above has been matched with the account on the server. */
  avatarSynced: boolean;
  bannerColor: BannerColor;
  homeIso2: string;
  destIso2: string;
  travelerType: TravelerType;
  diets: Diet[];
  currencyMode: CurrencyMode;
  sync: { email: boolean; calendar: boolean };
  alerts: { onBooking: boolean; fiveDaysBefore: boolean; onLanding: boolean };
  saved: Saved;
  readNotifs: string[];
  guideChats: Record<string, StoredGuideMsg[]>;
  username: string;
  fullName: string;
  bio: string;
  interests: string[];
  showTravelHistory: boolean;
  travelHistory: TravelStamp[];
  followingUsernames: string[];
  blockedUsernames: string[];
  restrictedUsernames: string[];
  /** Private accounts this person asked to follow and that haven't answered yet. */
  requestedUsernames: string[];
  /** Accounts that follow this person (signed-in only; loaded from the server). */
  followerUsernames: string[];
  /** People asking to follow this private account. Not stored on the device. */
  incomingRequests: PublicTravelerProfile[];
  /** Only people whose follow requests are accepted can follow a private account. */
  isPrivate: boolean;
  /** False while a signed-in account still has the made-up username from sign-up; null for guests. */
  usernameChosen: boolean | null;
  activityFlags: { exploredCulture: boolean; exploredDiscoverExtra: boolean };
  /** The traveller turned on noticing visits from the phone's location. Off until they do. */
  visitTracking: boolean;
  /** Countries and places noticed from the location (country badges). */
  visits: Visits;
  userPosts: CommunityPost[];
  likedPostIds: string[];
  repostedPostIds: string[];
  repostTimestamps: Record<string, string>;
  savedPostIds: string[];
  /** The poll choice this person picked, keyed by post id (one vote per poll). */
  userPollVotes: Record<string, string>;
  likedCommentIds: string[];
  deletedCommentIds: string[];
  userComments: Record<string, PostComment[]>;
  directMessages: DirectMessage[];
  communityNotifs: CommunityNotification[];
  readCommunityNotifIds: string[];

  /** Forgets this person's choices. The app language stays, and the introduction is not shown again. */
  resetUser: () => void;
  setTrip: (start: string, end: string) => void;
  setGuest: (g: boolean) => void;
  setOnboarded: (v: boolean) => void;
  applyRemote: (p: Partial<Pick<AppState, 'language' | 'homeIso2' | 'destIso2' | 'travelerType' | 'diets' | 'saved' | 'trip' | 'sync' | 'alerts'>>) => void;
  setLanguage: (l: Language) => void;
  setThemeMode: (m: ThemeMode) => void;
  setAvatarUri: (uri: string | null) => void;
  setBannerColor: (c: BannerColor) => void;
  setCountryPair: (home: string, dest: string) => void;
  swapCountries: () => void;
  setTravelerType: (t: TravelerType) => void;
  toggleDiet: (d: Diet) => void;
  clearDiets: () => void;
  clearUserData: () => void;
  setSync: (key: keyof AppState['sync'], on: boolean) => void;
  toggleSaved: (kind: keyof Saved, id: string) => void;
  markNotifsRead: (ids: string[]) => void;
  appendGuideMsg: (guideId: string, msg: StoredGuideMsg) => void;
  setGuideThread: (guideId: string, msgs: StoredGuideMsg[]) => void;
  setPublicIdentity: (p: Partial<Pick<AppState, 'username' | 'fullName' | 'bio' | 'interests' | 'showTravelHistory' | 'travelHistory'>>) => void;
  addTravelStamp: (iso2: string, year?: string) => void;
  removeTravelStamp: (iso2: string) => void;
  toggleFollowUsername: (username: string) => void;
  /** Follow state loaded from or confirmed by the server. */
  setSocial: (p: Partial<Pick<AppState, 'username' | 'followingUsernames' | 'blockedUsernames' | 'restrictedUsernames' | 'requestedUsernames' | 'followerUsernames' | 'incomingRequests' | 'isPrivate' | 'usernameChosen' | 'avatarUri' | 'avatarSynced'>>) => void;
  markActivity: (flag: 'exploredCulture' | 'exploredDiscoverExtra') => void;
  setVisitTracking: (on: boolean) => void;
  /** Records a detected country and places; true when any of them is new. */
  addVisits: (country: string | null, places: string[]) => boolean;
  /** Adds visits stored on the server; the earlier date wins. */
  mergeVisits: (v: Visits) => void;
  addUserPost: (post: CommunityPost) => void;
  toggleLikedPostId: (postId: string) => boolean;
  toggleRepostedPostId: (postId: string) => boolean;
  toggleSavedPostId: (postId: string) => boolean;
  /** Locks in this person's choice for a poll; a second choice is ignored. */
  setPollVote: (postId: string, optionId: string) => void;
  toggleLikedCommentId: (commentId: string) => boolean;
  appendPostComment: (postId: string, comment: PostComment) => void;
  deletePostCommentLocal: (postId: string, commentId: string) => void;
  appendDirectMessage: (msg: DirectMessage) => void;
  markDmThreadRead: (partnerUsername: string) => void;
  pushCommunityNotif: (n: CommunityNotification) => void;
  markAllCommunityNotifsRead: (extraIds?: string[]) => void;
  setCommunityRemote: (p: Partial<Pick<AppState, 'likedPostIds' | 'repostedPostIds' | 'repostTimestamps' | 'savedPostIds' | 'userPollVotes' | 'likedCommentIds' | 'directMessages' | 'communityNotifs'>>) => void;
  routeGuideOpen: boolean;
  setRouteGuideOpen: (open: boolean) => void;
  /** The floating guide's chat panel, opened from any screen; `guideAsk` is a question to send on open. */
  guideDrawerOpen: boolean;
  guideAsk: { text: string; at: number } | null;
  openGuideDrawer: (question?: string) => void;
  closeGuideDrawer: () => void;
}

const defaults = {
  guest: false,
  onboarded: false,
  avatarUri: null as string | null,
  avatarSynced: false,
  bannerColor: 'ocean' as BannerColor,
  trip: { start: '2026-12-14', end: '2026-12-20' },
  homeIso2: 'AZ',
  destIso2: 'JP',
  travelerType: 'tourist' as TravelerType,
  diets: [] as Diet[],
  currencyMode: 'local_home' as CurrencyMode,
  sync: { email: true, calendar: false },
  alerts: { onBooking: true, fiveDaysBefore: true, onLanding: true },
  saved: { restaurants: ['JP:AZ:familiarReal0', 'JP:JP:local0'], events: ['e1'], routes: [] } as Saved,
  readNotifs: [] as string[],
  guideChats: {} as Record<string, StoredGuideMsg[]>,
  username: 'zeroshock_traveler',
  fullName: '',
  bio: '',
  interests: ['culture', 'cuisine'] as string[],
  showTravelHistory: true,
  travelHistory: [{ iso2: 'JP', year: '2026' }] as TravelStamp[],
  followingUsernames: [] as string[], // new accounts follow nobody
  blockedUsernames: [] as string[],
  restrictedUsernames: [] as string[],
  requestedUsernames: [] as string[],
  followerUsernames: [] as string[],
  incomingRequests: [] as PublicTravelerProfile[],
  isPrivate: false,
  usernameChosen: null as boolean | null,
  activityFlags: { exploredCulture: true, exploredDiscoverExtra: false },
  visitTracking: false,
  visits: { countries: {}, places: {} } as Visits,
  userPosts: [] as CommunityPost[],
  likedPostIds: [] as string[],
  repostedPostIds: [] as string[],
  repostTimestamps: {} as Record<string, string>,
  savedPostIds: [] as string[],
  userPollVotes: {} as Record<string, string>,
  likedCommentIds: [] as string[],
  deletedCommentIds: [] as string[],
  userComments: {} as Record<string, PostComment[]>,
  directMessages: [] as DirectMessage[],
  communityNotifs: [] as CommunityNotification[],
  readCommunityNotifIds: [] as string[],
};

function readInitialThemeMode(): ThemeMode {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem('zeroshock-app-state');
      if (raw) {
        const savedMode = JSON.parse(raw)?.state?.themeMode;
        if (savedMode === 'light' || savedMode === 'dark' || savedMode === 'system') return savedMode;
      }
    } catch {
      // ignore storage errors
    }
  }
  return 'light'; // first visit: light (Açıq) until the person picks another theme
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      routeGuideOpen: false,
      guideDrawerOpen: false,
      guideAsk: null,
      language: 'az',
      themeMode: readInitialThemeMode(),
      ...defaults,

      resetUser: () => set({ ...defaults, onboarded: get().onboarded }),
      setTrip: (start, end) => set({ trip: { start, end } }),
      setGuest: (guest) => set({ guest }),
      setOnboarded: (onboarded) => set({ onboarded }),
      applyRemote: (p) => set(p),
      setLanguage: (language) => set({ language }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setAvatarUri: (avatarUri) => set({ avatarUri }),
      setBannerColor: (bannerColor) => set({ bannerColor }),
      setCountryPair: (homeIso2, destIso2) => set({ homeIso2, destIso2 }),
      swapCountries: () => set({ homeIso2: get().destIso2, destIso2: get().homeIso2 }),
      setTravelerType: (travelerType) => set({ travelerType }),
      toggleDiet: (d) => {
        const diets = get().diets;
        set({ diets: diets.includes(d) ? diets.filter((x) => x !== d) : [...diets, d] });
      },
      clearDiets: () => set({ diets: [] }),
      clearUserData: () => set({ ...defaults, saved: { restaurants: [], events: [], routes: [] }, onboarded: get().onboarded, guest: get().guest }),
      setSync: (key, on) => set({ sync: { ...get().sync, [key]: on } }),
      toggleSaved: (kind, id) => {
        const list = get().saved[kind];
        set({ saved: { ...get().saved, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } });
      },
      markNotifsRead: (ids) => {
        const next = [...new Set([...get().readNotifs, ...ids])];
        set({ readNotifs: next });
      },
      appendGuideMsg: (guideId, msg) => {
        const prev = get().guideChats[guideId] ?? [];
        if (prev.some((m) => m.id === msg.id)) return;
        set({ guideChats: { ...get().guideChats, [guideId]: [...prev, msg] } });
      },
      setGuideThread: (guideId, msgs) => {
        set({ guideChats: { ...get().guideChats, [guideId]: msgs } });
      },
      setPublicIdentity: (p) => set(p),
      addTravelStamp: (rawIso2, year) => {
        const iso2 = rawIso2.toUpperCase();
        const y = year || String(new Date().getFullYear());
        const prev = get().travelHistory;
        if (prev.some((t) => t.iso2 === iso2)) return;
        set({ travelHistory: [{ iso2, year: y }, ...prev] });
      },
      removeTravelStamp: (rawIso2) => {
        const iso2 = rawIso2.toUpperCase();
        set({ travelHistory: get().travelHistory.filter((t) => t.iso2 !== iso2) });
      },
      toggleFollowUsername: (rawUsername) => {
        const clean = rawUsername.trim().toLowerCase();
        if (!clean || clean === get().username.toLowerCase()) return;
        const prev = get().followingUsernames;
        set({
          followingUsernames: prev.includes(clean) ? prev.filter((u) => u !== clean) : [...prev, clean],
        });
      },
      markActivity: (flag) => {
        const prev = get().activityFlags;
        if (prev[flag]) return;
        set({ activityFlags: { ...prev, [flag]: true } });
      },
      setVisitTracking: (visitTracking) => set({ visitTracking }),
      addVisits: (country, placeIds) => {
        const { visits } = get();
        const now = new Date().toISOString();
        const countries = { ...visits.countries };
        const places = { ...visits.places };
        let added = false;
        // Being at a place also means being in its country (ids start with the country code).
        for (const code of [country, ...placeIds.map((id) => id.slice(0, 2))]) {
          if (code && !countries[code]) {
            countries[code] = now;
            added = true;
            get().addTravelStamp(code);
          }
        }
        for (const id of placeIds) {
          if (!places[id]) {
            places[id] = now;
            added = true;
          }
        }
        if (added) set({ visits: { countries, places } });
        return added;
      },
      mergeVisits: (remote) => {
        const { visits } = get();
        let changed = false;
        const merge = (mine: Record<string, string>, theirs: Record<string, string>) => {
          const out = { ...mine };
          for (const [k, at] of Object.entries(theirs)) {
            if (!out[k] || Date.parse(at) < Date.parse(out[k])) {
              out[k] = at;
              changed = true;
            }
          }
          return out;
        };
        const next = { countries: merge(visits.countries, remote.countries), places: merge(visits.places, remote.places) };
        if (!changed) return;
        set({ visits: next });
        for (const [code, at] of Object.entries(remote.countries)) get().addTravelStamp(code, at.slice(0, 4));
      },
      setRouteGuideOpen: (routeGuideOpen) => set({ routeGuideOpen }),
      openGuideDrawer: (question) =>
        set({ guideDrawerOpen: true, ...(question?.trim() ? { guideAsk: { text: question.trim(), at: Date.now() } } : {}) }),
      closeGuideDrawer: () => set({ guideDrawerOpen: false }),
      setSocial: (p) => set(p),
      addUserPost: (post) => {
        const prev = get().userPosts;
        if (prev.some((p) => p.id === post.id)) return;
        set({ userPosts: [post, ...prev] });
      },
      toggleLikedPostId: (postId) => {
        const prev = get().likedPostIds;
        const on = prev.includes(postId);
        set({ likedPostIds: on ? prev.filter((id) => id !== postId) : [...prev, postId] });
        return !on;
      },
      toggleRepostedPostId: (postId) => {
        const prev = get().repostedPostIds;
        const on = prev.includes(postId);
        const nextTimestamps = { ...get().repostTimestamps };
        if (on) delete nextTimestamps[postId];
        else nextTimestamps[postId] = new Date().toISOString();
        set({
          repostedPostIds: on ? prev.filter((id) => id !== postId) : [...prev, postId],
          repostTimestamps: nextTimestamps,
        });
        return !on;
      },
      toggleSavedPostId: (postId) => {
        const prev = get().savedPostIds;
        const on = prev.includes(postId);
        set({ savedPostIds: on ? prev.filter((id) => id !== postId) : [...prev, postId] });
        return !on;
      },
      setPollVote: (postId, optionId) => {
        const prev = get().userPollVotes;
        if (prev[postId]) return; // one vote per poll
        set({ userPollVotes: { ...prev, [postId]: optionId } });
      },
      toggleLikedCommentId: (commentId) => {
        const prev = get().likedCommentIds;
        const on = prev.includes(commentId);
        set({ likedCommentIds: on ? prev.filter((id) => id !== commentId) : [...prev, commentId] });
        return !on;
      },
      appendPostComment: (postId, comment) => {
        const prevMap = get().userComments;
        const list = prevMap[postId] ?? [];
        if (list.some((c) => c.id === comment.id)) return;
        set({ userComments: { ...prevMap, [postId]: [...list, comment] } });
      },
      deletePostCommentLocal: (postId, commentId) => {
        const prevMap = get().userComments;
        const nextList = (prevMap[postId] ?? []).filter(
          (c) => c.id !== commentId && c.parentCommentId !== commentId
        );
        set({
          userComments: { ...prevMap, [postId]: nextList },
          deletedCommentIds: [...new Set([...get().deletedCommentIds, commentId])],
        });
      },
      appendDirectMessage: (msg) => {
        const prev = get().directMessages;
        if (prev.some((m) => m.id === msg.id)) return;
        set({ directMessages: [...prev, msg] });
      },
      markDmThreadRead: (partnerUsername) => {
        const clean = partnerUsername.trim().toLowerCase();
        set({
          directMessages: get().directMessages.map((m) =>
            m.senderUsername.toLowerCase() === clean ? { ...m, isRead: true } : m
          ),
        });
      },
      pushCommunityNotif: (n) => {
        const prev = get().communityNotifs;
        if (prev.some((x) => x.id === n.id)) return;
        set({ communityNotifs: [n, ...prev] });
      },
      markAllCommunityNotifsRead: (extraIds = []) => {
        set({
          communityNotifs: get().communityNotifs.map((n) => ({ ...n, isRead: true })),
          readCommunityNotifIds: [...new Set([...get().readCommunityNotifIds, ...extraIds])],
        });
      },
      setCommunityRemote: (p) => set(p),
    }),
    {
      name: 'zeroshock-app-state',
      // v1: older versions started everyone following two demo travelers; drop them if never changed.
      version: 1,
      migrate: (persisted, version) => {
        const state = persisted as Partial<AppState>;
        const f = state?.followingUsernames;
        if (version < 1 && f?.length === 2 && f.includes('aysel.travels') && f.includes('leyla.kyoto')) {
          state.followingUsernames = [];
        }
        return state as AppState;
      },
      // During static web rendering (Node) there is no `window`: use a no-op store there.
      storage: createJSONStorage(() =>
        Platform.OS === 'web' && typeof window === 'undefined'
          ? { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} }
          : AsyncStorage
      ),
      partialize: ({ hydrated, routeGuideOpen: _rg, guideDrawerOpen: _gd, guideAsk: _ga, incomingRequests: _ir, ...rest }) => rest,
      onRehydrateStorage: () => () => useAppStore.setState({ hydrated: true }),
    }
  )
);

/** Currency shown next to every local price. */
export const useSecondCurrency = () =>
  useAppStore((s) => (s.currencyMode === 'local_usd' ? 'USD' : findCountry(s.homeIso2).currency));
