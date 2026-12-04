// Country badges: earned by actually being somewhere, as seen from the phone's location.
// Every supported country gets the same set, built from its sights (./cities) and restaurants.
import type { Language } from '../i18n/strings';
import type { BadgeDifficulty } from './badges';
import { citiesFor } from './cities';
import { countries, findCountry } from './countries';
import { restaurantPoints } from './restaurantPoints';
import type { Attraction } from './tokyo';

type L = Record<Language, string>;

export type VisitPlace = {
  id: string;
  name: L;
  kind: Attraction['category'] | 'restaurant';
  city?: L;
  lat: number;
  lng: number;
  /** How close (metres) the traveller has to be. */
  radius: number;
  mustSee: boolean;
};

/** Countries and places the traveller has been to, each with the date (ISO) it was first noticed. */
export type Visits = { countries: Record<string, string>; places: Record<string, string> };

export type CountryBadgeKind = 'arrived' | 'explorer' | 'complete' | 'mustsee' | 'foodie' | 'museums' | 'sacred' | 'nature' | 'cities';

export type CountryBadge = {
  /** "c:FR:arrived" — also stored in the public profile's unlocked_badges. */
  id: string;
  country: string;
  kind: CountryBadgeKind;
  difficulty: BadgeDifficulty;
  icon: string;
  title: L;
  howToEarn: L;
  current: number;
  target: number;
  unlocked: boolean;
};

const SIGHT_RADIUS = 150;
const PARK_RADIUS = 300;
const RESTAURANT_RADIUS = 60;
/** Sights that cover a large area. */
const WIDE: Record<string, number> = { 'FR-versailles': 500, 'FR-disneyland': 600, 'CN-greatwall': 600, 'CN-summerpalace': 500, 'CN-forbidden': 450, 'EG-pyramids': 600 };

const sights = new Map<string, VisitPlace[]>(countries.map(({ code }) => [code, citiesFor(code).flatMap((city) =>
  city.attractions.map((a): VisitPlace => ({
    // Visit ids start with the country code; the Tokyo sights have none of their own.
    id: a.id.startsWith(`${code}-`) ? a.id : `${code}-${a.id}`,
    name: a.name,
    kind: a.category,
    city: city.name,
    lat: a.lat,
    lng: a.lng,
    radius: WIDE[a.id] ?? (a.category === 'park' ? PARK_RADIUS : SIGHT_RADIUS),
    mustSee: a.tier === 1,
  })))]));

const restaurants = new Map<string, VisitPlace[]>(countries.map(({ code }) => [code, (restaurantPoints[code] ?? []).map(([name, lat, lng]): VisitPlace => ({
  id: `${code}-eat:${name}`,
  name: { az: name, en: name, ru: name },
  kind: 'restaurant',
  lat,
  lng,
  radius: RESTAURANT_RADIUS,
  mustSee: false,
}))]));

export const sightsIn = (country: string): VisitPlace[] => sights.get(country) ?? [];
export const restaurantsIn = (country: string): VisitPlace[] => restaurants.get(country) ?? [];
export const allVisitPlaces: { country: string; place: VisitPlace }[] = countries.flatMap(({ code }) =>
  [...sightsIn(code), ...restaurantsIn(code)].map((place) => ({ country: code, place })));

type Rule = {
  kind: CountryBadgeKind;
  difficulty: BadgeDifficulty;
  icon: string;
  title: (c: L) => L;
  howToEarn: (n: number, c: L) => L;
};

const RULES: Record<CountryBadgeKind, Rule> = {
  arrived: {
    kind: 'arrived', difficulty: 'easy', icon: '📍',
    title: (c) => ({ az: `${c.az}: ilk səfər`, en: `Visited ${c.en}`, ru: `${c.ru}: первый визит` }),
    howToEarn: (_, c) => ({ az: `${c.az} ərazisində olarkən tətbiqi açın.`, en: `Open the app while you are in ${c.en}.`, ru: `Откройте приложение, находясь в стране «${c.ru}».` }),
  },
  explorer: {
    kind: 'explorer', difficulty: 'medium', icon: '🧭',
    title: (c) => ({ az: `${c.az}: kəşfiyyatçı`, en: `${c.en} Explorer`, ru: `${c.ru}: исследователь` }),
    howToEarn: (n) => ({ az: `Siyahıdakı ${n} məkana gedin.`, en: `Visit ${n} places from the list.`, ru: `Посетите ${n} мест из списка.` }),
  },
  complete: {
    kind: 'complete', difficulty: 'legendary', icon: '👑',
    title: (c) => ({ az: `${c.az}: hər yeri gəzən`, en: `${c.en} Completionist`, ru: `${c.ru}: все места` }),
    howToEarn: (n) => ({ az: `Siyahıdakı bütün ${n} məkana gedin.`, en: `Visit all ${n} places on the list.`, ru: `Посетите все места из списка (${n}).` }),
  },
  mustsee: {
    kind: 'mustsee', difficulty: 'hard', icon: '⭐',
    title: () => ({ az: 'Mütləq görməli yerlər', en: 'Must-See Master', ru: 'Всё главное' }),
    howToEarn: (n) => ({ az: `Mütləq görməli ${n} yerin hamısına gedin.`, en: `Visit all ${n} must-see places.`, ru: `Посетите все главные места (${n}).` }),
  },
  foodie: {
    kind: 'foodie', difficulty: 'medium', icon: '🍽️',
    title: () => ({ az: 'Dad ovçusu', en: 'Local Foodie', ru: 'Местный гурман' }),
    howToEarn: (n) => ({ az: `Siyahıdakı ${n} restorana gedin.`, en: `Visit ${n} restaurants from the list.`, ru: `Посетите ресторанов из списка: ${n}.` }),
  },
  museums: {
    kind: 'museums', difficulty: 'medium', icon: '🏛️',
    title: () => ({ az: 'Muzey həvəskarı', en: 'Museum Lover', ru: 'Любитель музеев' }),
    howToEarn: (n) => ({ az: `${n} muzeyə gedin.`, en: `Visit ${n} museums.`, ru: `Посетите музеев: ${n}.` }),
  },
  sacred: {
    kind: 'sacred', difficulty: 'medium', icon: '🕌',
    title: () => ({ az: 'Məbədlər yolu', en: 'Sacred Places', ru: 'Святые места' }),
    howToEarn: (n) => ({ az: `${n} məbəd və ya ibadət yerinə gedin.`, en: `Visit ${n} temples or places of worship.`, ru: `Посетите храмов и святынь: ${n}.` }),
  },
  nature: {
    kind: 'nature', difficulty: 'medium', icon: '🌿',
    title: () => ({ az: 'Təbiət dostu', en: 'Nature Seeker', ru: 'Друг природы' }),
    howToEarn: (n) => ({ az: `${n} park və ya təbiət guşəsinə gedin.`, en: `Visit ${n} parks or nature spots.`, ru: `Посетите парков и природных мест: ${n}.` }),
  },
  cities: {
    kind: 'cities', difficulty: 'hard', icon: '🏙️',
    title: () => ({ az: 'Şəhərbəşəhər', en: 'City Hopper', ru: 'Из города в город' }),
    howToEarn: (n) => ({ az: `${n} fərqli şəhərdə siyahıdakı məkanlara gedin.`, en: `Visit listed places in ${n} different cities.`, ru: `Побывайте в местах из списка в разных городах: ${n}.` }),
  },
};

/** All badges of one country with the traveller's progress. Badges the country has too few places for are left out. */
export function countryBadges(country: string, visits: Visits): CountryBadge[] {
  const name = findCountry(country).name;
  const all = sightsIn(country);
  const food = restaurantsIn(country);
  const been = (p: VisitPlace) => Boolean(visits.places[p.id]);
  const seen = all.filter(been);

  const badge = (kind: CountryBadgeKind, current: number, target: number): CountryBadge => {
    const r = RULES[kind];
    return {
      id: `c:${country}:${kind}`, country, kind, difficulty: r.difficulty, icon: r.icon,
      title: r.title(name), howToEarn: r.howToEarn(target, name),
      current: Math.min(current, target), target, unlocked: current >= target,
    };
  };
  const group = (kind: CountryBadgeKind, list: VisitPlace[], min: number, target: number) =>
    list.length >= min ? [badge(kind, list.filter(been).length, Math.min(target, list.length))] : [];

  const mustSee = all.filter((p) => p.mustSee);
  const cityCount = new Set(all.map((p) => p.city?.en)).size;
  return [
    badge('arrived', visits.countries[country] ? 1 : 0, 1),
    // Countries with ten places or fewer get a five-place step, so it differs from "all places".
    badge('explorer', seen.length, all.length > 10 ? 10 : 5),
    ...group('mustsee', mustSee, 2, mustSee.length),
    ...group('foodie', food, 2, 3),
    ...group('museums', all.filter((p) => p.kind === 'museum'), 3, 3),
    ...group('sacred', all.filter((p) => p.kind === 'temple'), 3, 3),
    ...group('nature', all.filter((p) => p.kind === 'park'), 3, 3),
    ...(cityCount >= 2 ? [badge('cities', new Set(seen.map((p) => p.city?.en)).size, 2)] : []),
    badge('complete', seen.length, all.length),
  ];
}

/** Ids of every country badge earned, in all countries. */
export function earnedCountryBadges(visits: Visits): CountryBadge[] {
  const touched = new Set([...Object.keys(visits.countries), ...Object.keys(visits.places).map((id) => id.slice(0, 2))]);
  return countries.filter((c) => touched.has(c.code)).flatMap((c) => countryBadges(c.code, visits).filter((b) => b.unlocked));
}

const NOTHING: Visits = { countries: {}, places: {} };

/** How many country badges exist, in all countries together. */
export const COUNTRY_BADGE_TOTAL = countries.reduce((n, c) => n + countryBadges(c.code, NOTHING).length, 0);

/** The locked "first visit" badge of every country that is not in `earned`. */
export const unvisitedBadges = (earned: CountryBadge[]): CountryBadge[] => {
  const have = new Set(earned.map((b) => b.id));
  return countries.map((c) => countryBadges(c.code, NOTHING)[0]).filter((b) => !have.has(b.id));
};

/** Reads a stored badge id ("c:FR:arrived") back into its badge, shown as earned. */
export function countryBadgeById(id: string): CountryBadge | null {
  const m = /^c:([A-Z]{2}):([a-z]+)$/.exec(id);
  if (!m || !sights.has(m[1])) return null;
  const found = countryBadges(m[1], NOTHING).find((b) => b.kind === m[2]);
  return found ? { ...found, current: found.target, unlocked: true } : null;
}
