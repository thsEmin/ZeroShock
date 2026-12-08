// DB-driven catalog store backed by Supabase (`countries`, `cities`, `dishes`, `places`, `events`, `attractions`).
// Persists the latest Supabase snapshot per country in AsyncStorage so switching tabs is instant and works offline;
// falls back to the local bundle only before the first DB fetch succeeds.
import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { supabase } from './supabase';
import { eventArt, foodArt } from '../data/art';
import { allAttractions, citiesFor, cityForAttraction, eventsFor, findCity, findEvent, findRestaurant, restaurantsFor, type City } from '../data/cities';
import { countries as fallbackCountries, findCountry as fallbackFindCountry, type Country } from '../data/countries';
import { categoryLabels, dateLabel, type EventCategory } from '../data/events';
import {
  discoverForCountry,
  findLocalGuide,
  guidesForCountry,
  localGuideUsername,
  type ClothingCategory,
  type DiscoverKind,
  type GuideSpecialty,
  type MusicCategory,
} from '../data/discoverExtra';
import { SAMPLE_RATES_PER_USD, type Price } from '../data/money';
import type { Attraction, Diet, EventItem, Restaurant, Tier } from '../data/tokyo';
import type { Language } from '../i18n/strings';

type L = Record<Language, string>;

export type CatalogCity = City & { slug: string; isMain?: boolean };
export type CatalogPlace = Restaurant & { citySlug?: string; cityName?: L };
export type CatalogEvent = EventItem & { citySlug?: string };
export type CatalogDiscoverItem = {
  id: string;
  countryIso2: string;
  citySlug?: string;
  cityName: L;
  kind: DiscoverKind;
  category: ClothingCategory | MusicCategory;
  title: L;
  subtitle: L;
  about: L;
  area?: string;
  venue?: string;
  price?: Price;
  website?: string;
  photo?: Restaurant['photo'];
  fallbackPhoto?: number;
  lat?: number;
  lng?: number;
  rating?: number;
  reviews?: number;
  openNow?: boolean;
};
export type CatalogLocalGuide = {
  id: string;
  username: string;
  countryIso2: string;
  citySlug: string;
  cityName: L;
  name: string;
  role: L;
  bio: L;
  highlights: { az: string[]; en: string[]; ru: string[] };
  languages: string[];
  specialties: GuideSpecialty[];
  experienceYears: number;
  rating: number;
  reviewsCount: number;
  hourlyUsd: number;
  price: Price;
  responseTime: L;
  verified: boolean;
  online: boolean;
  gender: 'f' | 'm';
  avatarUrl?: string;
};

type DbCountryRow = {
  code: string;
  currency: string;
  continent: Country['continent'];
  name: L;
  city_name: L;
  airport_iata: string;
  lat: number;
  lng: number;
  transit: 'metro' | 'bus';
  fare_usd: number;
  emergency: string;
  flag_url: string;
  photo_url?: string | null;
};

type DbCityRow = {
  id: string;
  country_iso2: string;
  slug: string;
  name: L;
  is_main: boolean;
  sort_order: number;
  airport_iata: string | null;
  lat: number;
  lng: number;
  transit: 'metro' | 'bus';
  fare_usd: number;
  emergency: string;
  cuisines: L[];
};

type DbDishRow = {
  id: string;
  country_iso2: string;
  sort_order: number;
  name: L;
  about: L;
  usd_min: number;
  usd_max: number;
  diets: string[];
  photo_url: string | null;
};

type DbPlaceRow = {
  id: string;
  country_iso2: string;
  city_slug: string | null;
  city_name: L | null;
  mode: 'local' | 'familiar';
  cuisine: string | null;
  homes: string[];
  name: string;
  area: string | null;
  about: L | null;
  diets: string[];
  website: string | null;
  photo_url: string | null;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  reviews_count: number | null;
  usd_min: number | null;
  usd_max: number | null;
  top_pick: boolean | null;
  open_now: boolean | null;
};

type DbEventRow = {
  id: string;
  country_iso2: string;
  city_slug: string | null;
  venue: string | null;
  start_date: string;
  end_date: string;
  approx: boolean;
  category: EventCategory;
  title: L;
  usd: number;
  website: string | null;
  photo_url: string | null;
};

type DbAttractionRow = {
  id: string;
  country_iso2: string;
  city_slug: string | null;
  city_name: L;
  city_lat: number;
  city_lng: number;
  transit: 'metro' | 'bus';
  fare_usd: number;
  tier: Tier;
  category: Attraction['category'];
  lat: number;
  lng: number;
  mins: number;
  usd: number;
  name: L;
  short_name: L;
  photo_url: string | null;
  website: string | null;
};

type DbDiscoverRow = {
  id: string;
  country_iso2: string;
  city_slug: string | null;
  city_name: L;
  kind: DiscoverKind;
  category: ClothingCategory | MusicCategory;
  title: L;
  subtitle: L;
  about: L;
  area: string | null;
  venue: string | null;
  usd_min: number;
  usd_max: number | null;
  website: string | null;
  photo_url: string | null;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  reviews_count: number | null;
  open_now: boolean | null;
};

type DbLocalGuideRow = {
  id: string;
  country_iso2: string;
  city_slug: string;
  city_name: L;
  name: string;
  role: L;
  bio: L;
  highlights: { az: string[]; en: string[]; ru: string[] };
  languages: string[];
  specialties: GuideSpecialty[];
  experience_years: number;
  rating: number;
  reviews_count: number;
  hourly_usd: number;
  response_time: L;
  verified: boolean;
  online: boolean;
  avatar_url: string | null;
};

export type CountrySnapshot = {
  syncedAt: number;
  cities: DbCityRow[];
  dishes: DbDishRow[];
  places: DbPlaceRow[];
  events: DbEventRow[];
  attractions: DbAttractionRow[];
  discover: DbDiscoverRow[];
  guides: DbLocalGuideRow[];
};

const COUNTRY_TTL_MS = 10 * 60 * 1000;
const COUNTRIES_TTL_MS = 6 * 60 * 60 * 1000;

interface CatalogState {
  countriesList: DbCountryRow[];
  countriesSyncedAt: number;
  byCountry: Record<string, CountrySnapshot>;
  loadingCodes: Record<string, boolean>;
  setCountries: (rows: DbCountryRow[]) => void;
  setCountryData: (code: string, snap: CountrySnapshot) => void;
  setLoading: (code: string, on: boolean) => void;
}

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set) => ({
      countriesList: [],
      countriesSyncedAt: 0,
      byCountry: {},
      loadingCodes: {},
      setCountries: (countriesList) => set({ countriesList, countriesSyncedAt: Date.now() }),
      setCountryData: (code, snap) =>
        set((st) => ({
          byCountry: { ...st.byCountry, [code]: snap },
        })),
      setLoading: (code, on) =>
        set((st) => ({
          loadingCodes: { ...st.loadingCodes, [code]: on },
        })),
    }),
    {
      name: 'zeroshock-catalog-v3',
      storage: createJSONStorage(() =>
        Platform.OS === 'web' && typeof window === 'undefined'
          ? { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} }
          : AsyncStorage
      ),
      partialize: ({ countriesList, countriesSyncedAt, byCountry }) => ({ countriesList, countriesSyncedAt, byCountry }),
    }
  )
);

const inflightCountries = { p: null as Promise<void> | null };
const inflightByCode = new Map<string, Promise<void>>();

export function ensureCountries(): Promise<void> {
  if (!supabase) return Promise.resolve();
  const db = supabase;
  const st = useCatalogStore.getState();
  if (st.countriesList.length > 0 && Date.now() - st.countriesSyncedAt < COUNTRIES_TTL_MS) return Promise.resolve();
  if (inflightCountries.p) return inflightCountries.p;

  inflightCountries.p = (async () => {
    try {
      const { data, error } = await db.from('countries').select('*');
      if (!error && Array.isArray(data) && data.length > 0) {
        useCatalogStore.getState().setCountries(data as DbCountryRow[]);
      }
    } catch {
      // keep cached/fallback countries offline
    } finally {
      inflightCountries.p = null;
    }
  })();
  return inflightCountries.p;
}

export function ensureCountryCatalog(rawCode: string): Promise<void> {
  const code = rawCode.toUpperCase();
  if (!supabase || !/^[A-Z]{2}$/.test(code)) return Promise.resolve();
  const db = supabase;
  const st = useCatalogStore.getState();
  const existing = st.byCountry[code];
  if (existing && Date.now() - existing.syncedAt < COUNTRY_TTL_MS) return Promise.resolve();
  const existingPromise = inflightByCode.get(code);
  if (existingPromise) return existingPromise;

  useCatalogStore.getState().setLoading(code, true);
  const p = (async () => {
    try {
      const [citiesRes, dishesRes, placesRes, eventsRes, attrRes, discRes, guidesRes] = await Promise.all([
        db.from('cities').select('*').eq('country_iso2', code).order('sort_order', { ascending: true }),
        db.from('dishes').select('*').eq('country_iso2', code).order('sort_order', { ascending: true }),
        db.from('places').select('*').eq('country_iso2', code),
        db.from('events').select('*').eq('country_iso2', code).order('start_date', { ascending: true }),
        db.from('attractions').select('*').eq('country_iso2', code).order('tier', { ascending: true }),
        db.from('discover_items').select('*').eq('country_iso2', code),
        db.from('local_guides').select('*').eq('country_iso2', code),
      ]);
      if (citiesRes.error || dishesRes.error || placesRes.error || eventsRes.error || attrRes.error) return;
      useCatalogStore.getState().setCountryData(code, {
        syncedAt: Date.now(),
        cities: (citiesRes.data as DbCityRow[] | null) ?? [],
        dishes: (dishesRes.data as DbDishRow[] | null) ?? [],
        places: (placesRes.data as DbPlaceRow[] | null) ?? [],
        events: (eventsRes.data as DbEventRow[] | null) ?? [],
        attractions: (attrRes.data as DbAttractionRow[] | null) ?? [],
        discover: !discRes.error ? ((discRes.data as DbDiscoverRow[] | null) ?? []) : [],
        guides: !guidesRes.error ? ((guidesRes.data as DbLocalGuideRow[] | null) ?? []) : [],
      });
    } catch {
      // offline/timeout: keep cached data
    } finally {
      useCatalogStore.getState().setLoading(code, false);
      inflightByCode.delete(code);
    }
  })();
  inflightByCode.set(code, p);
  return p;
}

function nicePrice(usd: number, currency: string, approx = true): Price {
  const rate = SAMPLE_RATES_PER_USD[currency] ?? 1;
  const v = usd * rate;
  if (v <= 0) return { amount: 0, currency, approx: false };
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1);
  return { amount: Math.round(v / mag) * mag, currency, approx };
}

const cuisineLabels: Record<string, L> = {
  azerbaijani: { az: 'Azərbaycan mətbəxi', en: 'Azerbaijani', ru: 'Азербайджанская кухня' },
  azIranian: { az: 'Azərbaycan və İran mətbəxi', en: 'Azerbaijani & Iranian', ru: 'Азербайджанская и иранская кухня' },
  georgian: { az: 'Gürcü mətbəxi', en: 'Georgian', ru: 'Грузинская кухня' },
  persian: { az: 'İran mətbəxi', en: 'Persian', ru: 'Персидская кухня' },
  turkish: { az: 'Türk mətbəxi', en: 'Turkish', ru: 'Турецкая кухня' },
};

const validDiets = new Set<Diet>(['halal', 'vegetarian', 'vegan', 'gluten_free']);
const parseDiets = (arr: string[] | null): Diet[] => (arr ?? []).filter((d): d is Diet => validDiets.has(d as Diet));
const remotePhoto = (url: string | null) => (url && /^https?:\/\//i.test(url) ? { uri: url } : undefined);
const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'main';

function countryCurrency(code: string): string {
  const dbC = useCatalogStore.getState().countriesList.find((x) => x.code === code);
  return dbC?.currency ?? fallbackFindCountry(code).currency;
}

export function getCatalogCountry(code: string): Country {
  const list = useCatalogStore.getState().countriesList;
  const hit = list.find((c) => c.code === code);
  if (hit) return { code: hit.code, currency: hit.currency, continent: hit.continent, name: hit.name };
  return fallbackFindCountry(code);
}

function mapAttraction(row: DbAttractionRow, currency: string): Attraction {
  return {
    id: row.id,
    tier: row.tier,
    category: row.category,
    lat: row.lat,
    lng: row.lng,
    mins: row.mins,
    name: row.name,
    short: row.short_name,
    price: nicePrice(row.usd, currency),
  };
}

function mapCitiesFromSnap(code: string, snap?: CountrySnapshot, dbCountry?: DbCountryRow): CatalogCity[] {
  const currency = dbCountry?.currency ?? countryCurrency(code);
  if (snap && snap.cities.length > 0) {
    return snap.cities.map((c): CatalogCity => {
      const cityAttrs = snap.attractions
        .filter((a) => (a.city_slug ? a.city_slug === c.slug : slugify(a.city_name.en) === c.slug))
        .sort((a, b) => a.tier - b.tier)
        .map((a) => mapAttraction(a, currency));
      return {
        country: code,
        slug: c.slug,
        isMain: c.is_main,
        name: c.name,
        airport: c.airport_iata ?? dbCountry?.airport_iata ?? findCity(code).airport,
        center: { lat: c.lat, lng: c.lng },
        transit: c.transit,
        fareUsd: c.fare_usd,
        emergency: c.emergency,
        cuisines: Array.isArray(c.cuisines) && c.cuisines.length ? c.cuisines : findCity(code).cuisines,
        attractions: cityAttrs.length ? cityAttrs : snap.attractions.map((a) => mapAttraction(a, currency)),
      };
    });
  }
  return citiesFor(code).map((c, idx) => ({ ...c, slug: slugify(c.name.en), isMain: idx === 0 }));
}

export function getCatalogCity(code: string): CatalogCity {
  const st = useCatalogStore.getState();
  const dbCountry = st.countriesList.find((x) => x.code === code);
  const cities = mapCitiesFromSnap(code, st.byCountry[code], dbCountry);
  return cities.find((c) => c.isMain) ?? cities[0];
}

function mapPlace(p: DbPlaceRow, currency: string): CatalogPlace {
  const kind: L = p.cuisine
    ? (cuisineLabels[p.cuisine] ?? { az: p.cuisine, en: p.cuisine, ru: p.cuisine })
    : { az: 'Yerli restoran', en: 'Local restaurant', ru: 'Местный ресторан' };
  const fallback = foodArt(kind.en);
  const price: Price | undefined = p.usd_min != null
    ? { ...nicePrice(p.usd_min, currency), max: p.usd_max != null ? nicePrice(p.usd_max, currency).amount : undefined }
    : undefined;
  return {
    id: p.id,
    mode: p.mode,
    citySlug: p.city_slug ?? undefined,
    cityName: p.city_name ?? undefined,
    name: p.name,
    area: p.area ?? p.city_name?.en ?? undefined,
    kind,
    about: p.about ?? undefined,
    diets: parseDiets(p.diets),
    website: p.website ?? undefined,
    photo: remotePhoto(p.photo_url) ?? fallback,
    fallbackPhoto: fallback,
    rating: p.rating ?? undefined,
    reviews: p.reviews_count ?? undefined,
    lat: p.lat ?? undefined,
    lng: p.lng ?? undefined,
    price,
    top: p.top_pick ?? undefined,
    openNow: p.open_now ?? undefined,
  };
}

function mapEvent(ev: DbEventRow, currency: string): CatalogEvent {
  const cat: EventCategory = ev.category in categoryLabels ? ev.category : 'festival';
  const fallback = eventArt[cat];
  const price: Price | undefined = ev.usd < 0 ? undefined : ev.usd > 0 ? nicePrice(ev.usd, currency) : { amount: 0, currency, approx: false };
  return {
    id: ev.id,
    citySlug: ev.city_slug ?? undefined,
    venue: ev.venue ?? undefined,
    start: ev.start_date,
    end: ev.end_date,
    date: dateLabel({ start: ev.start_date, end: ev.end_date, approx: ev.approx }),
    title: ev.title,
    category: categoryLabels[cat],
    price,
    website: ev.website ?? undefined,
    photo: remotePhoto(ev.photo_url) ?? fallback,
    fallbackPhoto: fallback,
  };
}

/** Reactive list of supported countries loaded from `public.countries` (with offline fallback). */
export function useCountriesCatalog(): Country[] {
  const rows = useCatalogStore((s) => s.countriesList);
  useEffect(() => {
    void ensureCountries();
  }, []);
  return useMemo(() => {
    if (!rows.length) return fallbackCountries;
    return rows.map((r): Country => ({ code: r.code, currency: r.currency, continent: r.continent, name: r.name }));
  }, [rows]);
}

export function useCountry(code: string): Country {
  const rows = useCatalogStore((s) => s.countriesList);
  useEffect(() => {
    void ensureCountries();
  }, []);
  return useMemo(() => {
    const hit = rows.find((r) => r.code === code);
    return hit ? { code: hit.code, currency: hit.currency, continent: hit.continent, name: hit.name } : fallbackFindCountry(code);
  }, [rows, code]);
}

/** Full DB catalog for destination (+ home cuisines/dishes). Automatically fetches & persists Supabase rows. */
export function useCountryCatalog(dest: string, home: string, lang: Language) {
  const countriesList = useCatalogStore((s) => s.countriesList);
  const destSnap = useCatalogStore((s) => s.byCountry[dest]);
  const homeSnap = useCatalogStore((s) => s.byCountry[home]);
  const loading = useCatalogStore((s) => Boolean(s.loadingCodes[dest]) && !s.byCountry[dest]);

  useEffect(() => {
    void ensureCountries();
    void ensureCountryCatalog(dest);
    if (home && home !== dest) void ensureCountryCatalog(home);
  }, [dest, home]);

  return useMemo(() => {
    const dbCountry = countriesList.find((x) => x.code === dest);
    const currency = dbCountry?.currency ?? fallbackFindCountry(dest).currency;
    const cities = mapCitiesFromSnap(dest, destSnap, dbCountry);
    const mainCity = cities.find((c) => c.isMain) ?? cities[0];

    let places: CatalogPlace[] = [];
    if (destSnap && destSnap.places.length > 0) {
      const raw = destSnap.places
        .filter((p) => p.mode === 'local' || !p.homes?.length || p.homes.includes(home))
        .map((p) => mapPlace(p, currency));

      // If DB has no familiar-mode restaurants for this home->dest pair yet, complement with home dishes from DB `dishes`.
      const hasFamiliar = raw.some((p) => p.mode === 'familiar');
      if (!hasFamiliar && homeSnap && homeSnap.dishes.length > 0) {
        const homeDishes = homeSnap.dishes.slice(0, 4).map((d): CatalogPlace => {
          const fallback = foodArt(d.name.en);
          return {
            id: `${dest}:${home}:dish:${d.id}`,
            mode: 'familiar',
            citySlug: mainCity.slug,
            name: d.name[lang],
            kind: { az: 'Doğma mətbəx üslubu', en: 'Home-style favourite', ru: 'Домашняя кухня' },
            about: d.about,
            diets: parseDiets(d.diets),
            price: { ...nicePrice(d.usd_min, currency), max: nicePrice(d.usd_max, currency).amount },
            photo: remotePhoto(d.photo_url) ?? fallback,
            fallbackPhoto: fallback,
          };
        });
        places = [...homeDishes, ...raw];
      } else {
        places = raw;
      }
    } else {
      places = restaurantsFor(home, dest, lang).map((r) => ({ ...r, citySlug: mainCity.slug }));
    }

    const events: CatalogEvent[] =
      destSnap && destSnap.events.length > 0
        ? destSnap.events.map((e) => mapEvent(e, currency))
        : eventsFor(dest).map((e) => ({ ...e, citySlug: mainCity.slug }));

    const attractions: Attraction[] =
      destSnap && destSnap.attractions.length > 0
        ? destSnap.attractions.map((a) => mapAttraction(a, currency))
        : cities.flatMap((c) => c.attractions);

    const discover: CatalogDiscoverItem[] =
      destSnap && Array.isArray(destSnap.discover) && destSnap.discover.length > 0
        ? destSnap.discover.map((d): CatalogDiscoverItem => {
            const fallback = eventArt[d.kind === 'music' ? 'concert' : 'city'];
            const price: Price = {
              ...nicePrice(d.usd_min, currency),
              ...(d.usd_max != null ? { max: nicePrice(d.usd_max, currency).amount } : {}),
            };
            return {
              id: d.id,
              countryIso2: d.country_iso2,
              citySlug: d.city_slug ?? undefined,
              cityName: d.city_name,
              kind: d.kind,
              category: d.category,
              title: d.title,
              subtitle: d.subtitle,
              about: d.about,
              area: d.area ?? undefined,
              venue: d.venue ?? undefined,
              price,
              website: d.website ?? undefined,
              photo: remotePhoto(d.photo_url) ?? fallback,
              fallbackPhoto: fallback,
              lat: d.lat ?? undefined,
              lng: d.lng ?? undefined,
              rating: d.rating ?? undefined,
              reviews: d.reviews_count ?? undefined,
              openNow: d.open_now ?? undefined,
            };
          })
        : discoverForCountry(dest).map((d): CatalogDiscoverItem => {
            const fallback = eventArt[d.kind === 'music' ? 'concert' : 'city'];
            return {
              id: d.id,
              countryIso2: d.countryIso2,
              citySlug: d.citySlug,
              cityName: d.cityName,
              kind: d.kind,
              category: d.category,
              title: d.title,
              subtitle: d.subtitle,
              about: d.about,
              area: d.area,
              venue: d.venue,
              price: { ...nicePrice(d.usdMin, currency), ...(d.usdMax != null ? { max: nicePrice(d.usdMax, currency).amount } : {}) },
              website: d.website,
              photo: fallback,
              fallbackPhoto: fallback,
              rating: d.rating,
              reviews: d.reviewsCount,
              openNow: d.openNow,
            };
          });

    const guides: CatalogLocalGuide[] =
      destSnap && Array.isArray(destSnap.guides) && destSnap.guides.length > 0
        ? destSnap.guides.map((g): CatalogLocalGuide => ({
            id: g.id,
            username: localGuideUsername(g.name),
            countryIso2: g.country_iso2,
            citySlug: g.city_slug,
            cityName: g.city_name,
            name: g.name,
            role: g.role,
            bio: g.bio,
            highlights: g.highlights,
            languages: g.languages ?? [],
            specialties: g.specialties ?? [],
            experienceYears: g.experience_years,
            rating: Number(g.rating),
            reviewsCount: g.reviews_count,
            hourlyUsd: Number(g.hourly_usd),
            price: nicePrice(Number(g.hourly_usd), currency),
            responseTime: g.response_time,
            verified: g.verified,
            online: g.online,
            gender: findLocalGuide(g.id)?.gender ?? 'f',
            avatarUrl: g.avatar_url ?? undefined,
          }))
        : guidesForCountry(dest).map((g): CatalogLocalGuide => ({
            ...g,
            username: localGuideUsername(g.name),
            price: nicePrice(g.hourlyUsd, currency),
          }));

    return { loading, hasDb: Boolean(destSnap), cities, mainCity, places, events, attractions, discover, guides };
  }, [loading, countriesList, destSnap, homeSnap, dest, home, lang]);
}

/** Resolves any LocalGuide by id from DB cache or bundled fallback, and loads its country catalog. */
export function useLocalGuide(guideId: string | undefined) {
  const byCountry = useCatalogStore((s) => s.byCountry);
  const countriesList = useCatalogStore((s) => s.countriesList);
  const countryCode = /^([A-Z]{2})-/.exec(guideId ?? '')?.[1] ?? '';

  useEffect(() => {
    void ensureCountries();
    if (countryCode) void ensureCountryCatalog(countryCode);
  }, [countryCode]);

  return useMemo(() => {
    if (!guideId) return undefined;
    const snap = countryCode ? byCountry[countryCode] : undefined;
    const currency = countriesList.find((x) => x.code === countryCode)?.currency ?? countryCurrency(countryCode || 'JP');
    const row = snap?.guides?.find((g) => g.id === guideId);
    if (row) {
      return {
        id: row.id,
        username: localGuideUsername(row.name),
        countryIso2: row.country_iso2,
        citySlug: row.city_slug,
        cityName: row.city_name,
        name: row.name,
        role: row.role,
        bio: row.bio,
        highlights: row.highlights,
        languages: row.languages ?? [],
        specialties: row.specialties ?? [],
        experienceYears: row.experience_years,
        rating: Number(row.rating),
        reviewsCount: row.reviews_count,
        hourlyUsd: Number(row.hourly_usd),
        price: nicePrice(Number(row.hourly_usd), currency),
        responseTime: row.response_time,
        verified: row.verified,
        online: row.online,
        gender: findLocalGuide(row.id)?.gender ?? 'f',
        avatarUrl: row.avatar_url ?? undefined,
      } satisfies CatalogLocalGuide;
    }
    const seed = findLocalGuide(guideId);
    return seed
      ? { ...seed, username: localGuideUsername(seed.name), price: nicePrice(seed.hourlyUsd, currency) }
      : undefined;
  }, [guideId, countryCode, byCountry, countriesList]);
}

/** Resolves route stop IDs & owning city from DB cache (plus offline fallback). */
export function useRouteCatalogLookup(ids: string[]) {
  const byCountry = useCatalogStore((s) => s.byCountry);
  const countriesList = useCatalogStore((s) => s.countriesList);

  const inferredCountries = useMemo(() => {
    const out = new Set<string>();
    for (const id of ids) {
      const m = /^([A-Z]{2})-/.exec(id);
      out.add(m ? m[1] : 'JP');
    }
    return [...out];
  }, [ids]);

  useEffect(() => {
    void ensureCountries();
    for (const code of inferredCountries) void ensureCountryCatalog(code);
  }, [inferredCountries]);

  return useMemo(() => {
    const attrMap = new Map<string, { attraction: Attraction; city: CatalogCity }>();
    for (const code of Object.keys(byCountry)) {
      const snap = byCountry[code];
      const dbCountry = countriesList.find((x) => x.code === code);
      const currency = dbCountry?.currency ?? countryCurrency(code);
      const cities = mapCitiesFromSnap(code, snap, dbCountry);
      const bySlug = new Map(cities.map((c) => [c.slug, c]));
      const fallbackCity = cities[0];
      for (const a of snap.attractions) {
        const mapped = mapAttraction(a, currency);
        const city = (a.city_slug ? bySlug.get(a.city_slug) : undefined) ?? fallbackCity;
        attrMap.set(a.id, { attraction: mapped, city });
      }
    }
    const selected: Attraction[] = [];
    let resolvedCity: CatalogCity | null = null;
    for (const id of ids) {
      const hit = attrMap.get(id);
      if (hit) {
        selected.push(hit.attraction);
        if (!resolvedCity) resolvedCity = hit.city;
      } else {
        const off = allAttractions.find((a) => a.id === id);
        if (off) {
          selected.push(off);
          if (!resolvedCity) {
            const c = cityForAttraction(id);
            resolvedCity = { ...c, slug: slugify(c.name.en) };
          }
        }
      }
    }
    return { selected, city: resolvedCity ?? getCatalogCity(inferredCountries[0] ?? 'JP') };
  }, [byCountry, countriesList, ids, inferredCountries]);
}

/** Resolves saved restaurant, event, and route IDs from DB catalog + offline fallback. */
export function useSavedCatalog(saved: { restaurants: string[]; events: string[]; routes: string[] }, lang: Language) {
  const byCountry = useCatalogStore((s) => s.byCountry);
  const countriesList = useCatalogStore((s) => s.countriesList);

  const neededCodes = useMemo(() => {
    const codes = new Set<string>();
    for (const id of saved.restaurants) {
      const m = /^([A-Z]{2}):/.exec(id);
      if (m) codes.add(m[1]);
      else if (id === 'r1' || id === 'r5') codes.add('JP');
    }
    for (const id of saved.events) {
      const m = /^([A-Z]{2})-/.exec(id);
      codes.add(m ? m[1] : 'JP');
    }
    for (const r of saved.routes) {
      for (const stopId of r.split('+')) {
        const m = /^([A-Z]{2})-/.exec(stopId);
        codes.add(m ? m[1] : 'JP');
      }
    }
    return [...codes];
  }, [saved]);

  useEffect(() => {
    void ensureCountries();
    for (const code of neededCodes) void ensureCountryCatalog(code);
  }, [neededCodes]);

  return useMemo(() => {
    const placeMap = new Map<string, CatalogPlace>();
    const eventMap = new Map<string, CatalogEvent>();
    const attrMap = new Map<string, Attraction>();

    for (const code of Object.keys(byCountry)) {
      const snap = byCountry[code];
      const dbCountry = countriesList.find((x) => x.code === code);
      const currency = dbCountry?.currency ?? countryCurrency(code);
      for (const p of snap.places) {
        const mapped = mapPlace(p, currency);
        placeMap.set(p.id, mapped);
        placeMap.set(`db:${p.id}`, mapped);
      }
      for (const e of snap.events) eventMap.set(e.id, mapEvent(e, currency));
      for (const a of snap.attractions) attrMap.set(a.id, mapAttraction(a, currency));
    }

    const resolveRestaurant = (id: string): CatalogPlace | undefined => {
      const normalizedId = id === 'r1' ? 'JP:familiar:0' : id === 'r5' ? 'JP:local:0' : id;
      const hit = placeMap.get(id) ?? placeMap.get(normalizedId);
      if (hit) return hit;
      // Map legacy runtime IDs (`JP:AZ:familiarReal0` -> `JP:familiar:0`, `JP:JP:local0` -> `JP:local:0`)
      const famMatch = /^([A-Z]{2}):[A-Z]{2}:familiarReal(\d+)$/.exec(id);
      if (famMatch && placeMap.has(`${famMatch[1]}:familiar:${famMatch[2]}`)) return placeMap.get(`${famMatch[1]}:familiar:${famMatch[2]}`);
      const locMatch = /^([A-Z]{2}):[A-Z]{2}:local(\d+)$/.exec(id);
      if (locMatch && placeMap.has(`${locMatch[1]}:local:${locMatch[2]}`)) return placeMap.get(`${locMatch[1]}:local:${locMatch[2]}`);
      return findRestaurant(id, lang);
    };

    const resolveEvent = (id: string): CatalogEvent | undefined => eventMap.get(id) ?? findEvent(id);
    const resolveAttraction = (id: string): Attraction | undefined => attrMap.get(id) ?? allAttractions.find((a) => a.id === id);

    return { resolveRestaurant, resolveEvent, resolveAttraction };
  }, [byCountry, countriesList, lang]);
}

/** Compatibility helper used by screens migrating incrementally. */
export function useRemoteCatalog(dest: string, home: string): { dbPlaces: Restaurant[]; dbEvents: EventItem[] } {
  const { places, events, hasDb } = useCountryCatalog(dest, home, 'en');
  return hasDb ? { dbPlaces: places, dbEvents: events } : { dbPlaces: [], dbEvents: [] };
}
