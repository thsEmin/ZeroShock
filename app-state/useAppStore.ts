// ZeroShock — global app state (Zustand + AsyncStorage persistence).
// Profile and Home write here; Culture, Explore (restaurants), Guide (RAG chat)
// and every PricePill read from here, so a change on one screen updates all tabs.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type TravelerType = 'tourist' | 'student' | 'expat';
export type Diet = 'halal' | 'vegetarian' | 'vegan' | 'gluten_free';
export type CurrencyMode = 'local_usd' | 'local_home';
export type Language = 'az' | 'en' | 'ru';

export interface Destination {
  countryIso2: string; // one of the 30 supported countries
  cityId: number | null;
}

interface AppState {
  language: Language; // UI language, also sent as `lang` to /comparisons and /chat
  homeIso2: string;
  homeCurrency: string; // e.g. 'AZN'
  destination: Destination;
  travelerType: TravelerType;
  diets: Diet[];
  currencyMode: CurrencyMode;
  sync: { email: boolean; calendar: boolean };
  alerts: { onBooking: boolean; fiveDaysBefore: boolean; onLanding: boolean };

  setLanguage: (l: Language) => void;
  setCountryPair: (homeIso2: string, destIso2: string) => void;
  swapCountries: () => void;
  setCity: (cityId: number) => void;
  setTravelerType: (t: TravelerType) => void;
  toggleDiet: (d: Diet) => void;
  setCurrencyMode: (m: CurrencyMode) => void;
  setSync: (key: keyof AppState['sync'], on: boolean) => void;
  setAlert: (key: keyof AppState['alerts'], on: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      language: 'az',
      homeIso2: 'AZ',
      homeCurrency: 'AZN',
      destination: { countryIso2: 'JP', cityId: null },
      travelerType: 'tourist',
      diets: [],
      currencyMode: 'local_home',
      sync: { email: true, calendar: false },
      alerts: { onBooking: true, fiveDaysBefore: true, onLanding: true },

      setLanguage: (language) => set({ language }),
      setCountryPair: (homeIso2, destIso2) =>
        set({ homeIso2, destination: { countryIso2: destIso2, cityId: null } }),
      swapCountries: () => {
        const { homeIso2, destination } = get();
        set({ homeIso2: destination.countryIso2, destination: { countryIso2: homeIso2, cityId: null } });
      },
      setCity: (cityId) => set({ destination: { ...get().destination, cityId } }),
      setTravelerType: (travelerType) => set({ travelerType }),
      toggleDiet: (d) => {
        const diets = get().diets;
        set({ diets: diets.includes(d) ? diets.filter((x) => x !== d) : [...diets, d] });
      },
      setCurrencyMode: (currencyMode) => set({ currencyMode }),
      setSync: (key, on) => set({ sync: { ...get().sync, [key]: on } }),
      setAlert: (key, on) => set({ alerts: { ...get().alerts, [key]: on } }),
    }),
    { name: 'zeroshock-app-state', storage: createJSONStorage(() => AsyncStorage) }
  )
);

// ---- Selectors used by other tabs ----

/** Culture tab: which pre-generated comparison to fetch. */
export const selectComparisonKey = (s: AppState) =>
  `${s.homeIso2}-${s.destination.countryIso2}`;

/** Explore → Food: sent as `filters.diets` to POST /restaurants/search. */
export const selectRestaurantFilters = (s: AppState) => ({
  diets: s.diets,
  homeIso2: s.homeIso2, // drives "Familiar taste" keywords
});

/** Guide: extra context sent with POST /chat so answers fit the persona. */
export const selectRagContext = (s: AppState) => ({
  lang: s.language,
  home_iso2: s.homeIso2,
  dest_iso2: s.destination.countryIso2,
  city_id: s.destination.cityId,
  traveler_type: s.travelerType, // tourist | student | expat
  diets: s.diets,
});

/** PricePill: which currency to show next to the local price. */
export const selectSecondCurrency = (s: AppState) =>
  s.currencyMode === 'local_usd' ? 'USD' : s.homeCurrency;
