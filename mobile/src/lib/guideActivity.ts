// Watches how the person uses the app so the floating guide can offer help at the right moment.
// Everything here is rule based and stays on the device: no touch data is sent anywhere.
//
// Signals kept per screen:
//  - lastTap:      last tap or key press (scrolls don't count: reading is not "doing" something)
//  - lastActivity: last touch of any kind, keyboard, or screen change
//  - scrollsSinceTap: scroll gestures since the last tap (lots of scrolling, no taps = searching)
//  - hops:         recent screen changes (jumping between tabs quickly = looking for something)
//  - returnedAfterMs: how long the app was in the background before coming back
import { AppState, Keyboard, Platform, type GestureResponderEvent } from 'react-native';

const TAP_SLOP = 12; // px a finger may move and still count as a tap

export const activity = {
  lastTap: Date.now(),
  lastActivity: Date.now(),
  screenEnteredAt: Date.now(),
  sessionStartedAt: Date.now(),
  scrollsSinceTap: 0,
  hops: [] as number[],
  keyboardOpen: false,
  /** Set once when the app comes back from the background; the guide reads and clears it. */
  returnedAfterMs: 0,
  /** Bumped on every tap or key press, so the guide knows a new idle stretch started. */
  tapSeq: 0,
};

function markTap() {
  const now = Date.now();
  activity.lastTap = now;
  activity.lastActivity = now;
  activity.scrollsSinceTap = 0;
  activity.tapSeq += 1;
}

function markScroll() {
  activity.lastActivity = Date.now();
  activity.scrollsSinceTap += 1;
}

/** Called when the visible screen changes. */
export function markScreenChange() {
  const now = Date.now();
  activity.screenEnteredAt = now;
  activity.hops = [...activity.hops.filter((t) => now - t < 30_000), now];
  markTap();
  activity.scrollsSinceTap = 0;
}

// ---- touch capture on the app's root view (native). Touch events bubble, so the root sees every
// touch without taking it away from the button or list that handles it.
let touchStart: { x: number; y: number } | null = null;
export const activityTouchHandlers = {
  onTouchStart: (e: GestureResponderEvent) => {
    touchStart = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    activity.lastActivity = Date.now();
  },
  onTouchEnd: (e: GestureResponderEvent) => {
    const s = touchStart;
    touchStart = null;
    if (!s) return;
    const moved = Math.hypot(e.nativeEvent.pageX - s.x, e.nativeEvent.pageY - s.y);
    if (moved > TAP_SLOP) markScroll();
    else markTap();
  },
};

let started = false;
/** Starts the keyboard, app-state and (on web) mouse listeners. Safe to call more than once. */
export function startActivityTracking() {
  if (started) return;
  started = true;

  Keyboard.addListener('keyboardDidShow', () => { activity.keyboardOpen = true; markTap(); });
  Keyboard.addListener('keyboardDidHide', () => { activity.keyboardOpen = false; markTap(); });

  let backgroundAt = 0;
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      if (backgroundAt) activity.returnedAfterMs = Date.now() - backgroundAt;
      backgroundAt = 0;
      markTap();
    } else if (!backgroundAt) {
      backgroundAt = Date.now();
    }
  });

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    let down: { x: number; y: number } | null = null;
    window.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; activity.lastActivity = Date.now(); }, true);
    window.addEventListener('pointerup', (e) => {
      const s = down;
      down = null;
      if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > TAP_SLOP) markScroll();
      else markTap();
    }, true);
    window.addEventListener('keydown', markTap, true);
    // A mouse wheel sends many events per flick: count one scroll per burst.
    let lastWheel = 0;
    window.addEventListener('wheel', () => {
      const now = Date.now();
      if (now - lastWheel > 450) markScroll();
      else activity.lastActivity = now;
      lastWheel = now;
    }, { capture: true, passive: true });
  }
}
