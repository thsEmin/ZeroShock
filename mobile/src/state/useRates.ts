// Live exchange rates (units per 1 USD), kept on the device so they also work offline.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

interface RatesState {
  rates: Record<string, number>; // empty until the first successful download
  updatedAt: number; // ms
}

export const useRates = create<RatesState>()(
  persist((): RatesState => ({ rates: {}, updatedAt: 0 }), {
    name: 'zeroshock-rates',
    // During static web rendering (Node) there is no `window`: use a no-op store there.
    storage: createJSONStorage(() =>
      Platform.OS === 'web' && typeof window === 'undefined'
        ? { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} }
        : AsyncStorage
    ),
  })
);
