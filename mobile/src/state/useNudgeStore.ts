// What the floating guide remembers about its tips, kept on the device between launches:
// when each tip was last shown, and how the person reacted overall.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

interface NudgeState {
  /** Tip key → when it was last shown (ms). */
  seen: Record<string, number>;
  /** How many times the person opened the AI guide. */
  guideOpens: number;
  /** Tips closed with × in a row, across launches. Reset when a tip is tapped. */
  dismissStreak: number;
  /** When set, no tips are shown before this time (ms). */
  quietUntil: number;
  /** The person's own switch in Preferences → Guide tips. */
  tipsEnabled: boolean;
  setTipsEnabled: (on: boolean) => void;
  markSeen: (key: string) => void;
  markGuideOpened: () => void;
  markAccepted: () => void;
  markDismissed: () => void;
  reset: () => void;
}

const DAY = 24 * 60 * 60 * 1000;

export const useNudgeStore = create<NudgeState>()(
  persist(
    (set, get) => ({
      seen: {},
      guideOpens: 0,
      dismissStreak: 0,
      quietUntil: 0,
      tipsEnabled: true,
      setTipsEnabled: (on) => set(on ? { tipsEnabled: true, dismissStreak: 0, quietUntil: 0 } : { tipsEnabled: false }),
      markSeen: (key) => set({ seen: { ...get().seen, [key]: Date.now() } }),
      markGuideOpened: () => set({ guideOpens: get().guideOpens + 1 }),
      markAccepted: () => set({ dismissStreak: 0 }),
      markDismissed: () => {
        const streak = get().dismissStreak + 1;
        // Closed 3 tips in a row: the person clearly doesn't want them. Stay quiet for a day,
        // then a week if it keeps happening.
        const quietUntil = streak >= 6 ? Date.now() + 7 * DAY : streak >= 3 ? Date.now() + DAY : get().quietUntil;
        set({ dismissStreak: streak, quietUntil });
      },
      reset: () => set({ seen: {}, guideOpens: 0, dismissStreak: 0, quietUntil: 0 }),
    }),
    {
      name: 'zeroshock-guide-nudges',
      storage: createJSONStorage(() =>
        Platform.OS === 'web' && typeof window === 'undefined'
          ? { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} }
          : AsyncStorage
      ),
      partialize: ({ seen, guideOpens, dismissStreak, quietUntil, tipsEnabled }) => ({ seen, guideOpens, dismissStreak, quietUntil, tipsEnabled }),
    }
  )
);
