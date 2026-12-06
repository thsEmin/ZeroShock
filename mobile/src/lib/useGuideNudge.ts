// Decides when the floating guide speaks up. Checks once a second whether a moment happened
// (see guideActivity.ts), then asks guideNudges.ts which tip fits. Limits keep it helpful, not pushy:
//  - at most MAX_PER_SESSION tips per app launch, at least MIN_GAP_MS apart;
//  - while the person stays idle, another tip can follow once the idle time passes again;
//  - a tip hides by itself after AUTO_HIDE_MS, or when the screen changes;
//  - closing three tips with × silences the guide until the next launch; closing three in a row
//    (across launches) silences it for a day (see useNudgeStore).
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { router, useGlobalSearchParams } from 'expo-router';
import { activity, markScreenChange, startActivityTracking } from './guideActivity';
import { idleSecondsFor, pickNudge, screenOf, type Nudge, type Trigger } from './guideNudges';
import { useAppStore } from '../state/useAppStore';
import { useNudgeStore } from '../state/useNudgeStore';

const MAX_PER_SESSION = 12;
const MIN_GAP_MS = 45 * 1000;
const AUTO_HIDE_MS = 15 * 1000;
const RETURN_AFTER_MS = 60 * 60 * 1000; // "welcome back" after 1+ hour away
const HOP_WINDOW_MS = 20 * 1000;
const HOPS_TO_TRIGGER = 3;
const AIMLESS_SCROLLS = 4;
const AIMLESS_MS = 12 * 1000;
const SESSION_DISMISS_LIMIT = 3;

// Per app launch (not saved).
const session = { shown: 0, lastShownAt: 0, dismissed: 0, pendingReturn: false };

export type ShownNudge = Nudge & { shownAt: number };

export function useGuideNudge(enabled: boolean, path: string) {
  const params = useGlobalSearchParams<{ view?: string; tab?: string }>();
  const screen = screenOf(path, { view: typeof params.view === 'string' ? params.view : undefined, tab: typeof params.tab === 'string' ? params.tab : undefined });
  const exploreTab = typeof params.tab === 'string' ? params.tab : undefined;
  const [nudge, setNudge] = useState<ShownNudge | null>(null);

  // The once-a-second check reads the newest values from here.
  const latest = useRef({ enabled, screen, exploreTab, nudge });
  useEffect(() => {
    latest.current = { enabled, screen, exploreTab, nudge };
  });

  useEffect(() => startActivityTracking(), []);

  // A new screen: drop a tip meant for the old one (adjusting state during render)…
  const screenKey = `${path}|${screen}`;
  const [lastScreenKey, setLastScreenKey] = useState(screenKey);
  if (screenKey !== lastScreenKey) {
    setLastScreenKey(screenKey);
    setNudge(null);
  }
  // …and count the hop and guide visits.
  useEffect(() => {
    markScreenChange();
    if (path === '/guide') useNudgeStore.getState().markGuideOpened();
  }, [screenKey, path]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const { enabled: on, screen: scr, exploreTab: tab, nudge: current } = latest.current;

      const tipsOn = useNudgeStore.getState().tipsEnabled;
      if (current) {
        if (!tipsOn || now - current.shownAt > AUTO_HIDE_MS) setNudge(null);
        return;
      }

      if (activity.returnedAfterMs) {
        if (activity.returnedAfterMs >= RETURN_AFTER_MS) session.pendingReturn = true;
        activity.returnedAfterMs = 0;
      }

      const store = useNudgeStore.getState();
      const app = useAppStore.getState();
      if (!on || !tipsOn || !app.hydrated || !useNudgeStore.persist.hasHydrated()) return;
      if (activity.keyboardOpen || now < store.quietUntil) return;
      if (session.dismissed >= SESSION_DISMISS_LIMIT || session.shown >= MAX_PER_SESSION) return;
      if (session.lastShownAt && now - session.lastShownAt < MIN_GAP_MS) return;

      let trigger: Trigger | null = null;
      const recentHops = activity.hops.filter((t) => now - t < HOP_WINDOW_MS);
      const sinceTap = now - activity.lastTap;
      if (session.pendingReturn && now - activity.lastActivity > 2500) {
        trigger = 'return';
        session.pendingReturn = false;
      } else if (recentHops.length >= HOPS_TO_TRIGGER && now - recentHops[recentHops.length - 1] > 3000) {
        trigger = 'hopping';
        activity.hops = [];
      } else if (activity.scrollsSinceTap >= AIMLESS_SCROLLS && sinceTap >= AIMLESS_MS && now - activity.screenEnteredAt >= AIMLESS_MS) {
        trigger = 'aimless';
        activity.scrollsSinceTap = 0;
      } else if (now - Math.max(activity.lastActivity, session.lastShownAt) >= idleSecondsFor(scr) * 1000) {
        // Idle since the last touch, or since the last tip if the person is still sitting there.
        trigger = 'idle';
      }
      if (!trigger) return;

      const picked = pickNudge({
        trigger,
        screen: scr,
        exploreTab: tab,
        now: new Date(now),
        lang: app.language,
        homeIso2: app.homeIso2,
        destIso2: app.destIso2,
        trip: app.trip,
        travelerType: app.travelerType,
        diets: app.diets,
        interests: app.interests,
        saved: app.saved,
        guideOpens: store.guideOpens,
        sessionMinutes: (now - activity.sessionStartedAt) / 60000,
        seen: store.seen,
      });
      if (!picked) return;

      store.markSeen(picked.key);
      session.shown += 1;
      session.lastShownAt = now;
      setNudge({ ...picked, shownAt: now });
      AccessibilityInfo.announceForAccessibility(picked.text);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  /** Tapped the bubble: do what it offers. */
  const accept = () => {
    const current = nudge;
    if (!current) return;
    setNudge(null);
    session.dismissed = 0;
    useNudgeStore.getState().markAccepted();
    const a = current.action;
    if (a.type === 'ask') useAppStore.getState().openGuideDrawer(a.prompt);
    else if (a.type === 'go') router.push(a.href as never);
    else if (path === '/route') useAppStore.getState().setRouteGuideOpen(true);
    else useAppStore.getState().openGuideDrawer();
  };

  /** Closed with ×. */
  const dismiss = () => {
    setNudge(null);
    session.dismissed += 1;
    useNudgeStore.getState().markDismissed();
  };

  /** Hide without counting it as a "no" (e.g. the person tapped the guide button itself). */
  const clear = () => setNudge(null);

  return { nudge, accept, dismiss, clear };
}
