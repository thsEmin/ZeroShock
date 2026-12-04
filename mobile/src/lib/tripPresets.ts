// Ready-made day trips for a city, built from its own places so every city in the catalog gets them.
import { tierOfPlace, type City } from '../data/cities';
import type { Attraction } from '../data/tokyo';
import type { Language } from '../i18n/strings';
import { km, optimize, type RouteStart } from './optimizer';

export type TripPresetKind = 'classic' | 'culture' | 'relaxed' | 'walk';
export type TripPreset = {
  /** Unique within the city: the kind, plus a number for walking trips. */
  key: string;
  kind: TripPresetKind;
  /** Every leg between places is on foot (no bus or metro). */
  walk: boolean;
  /** For walking trips: the best-known place of the area, used in the title. */
  area?: Record<Language, string>;
  /** Stops in the order they are visited. */
  stops: Attraction[];
  /** Visiting plus travel between stops, in minutes. */
  minutes: number;
  /** Kilometres on foot (straight line between places). */
  walkKm: number;
  /** Entry tickets, in the city's currency. */
  entry: number;
  currency: string;
};

const DAY_TRIP_KM = 12; // farther places (Versailles and the like) are day trips of their own
const DAY_VISIT_MINUTES = 7 * 60; // plus travel, a full day of about 8–9 hours
const EASY_VISIT_MINUTES = 6 * 60;
/** A walking trip only joins places this close to one already in it… */
const WALK_HOP_KM = 1.5;
/** …and keeps them all within this distance of its first place, so the day stays walkable. */
const WALK_RADIUS_KM = 2.2;
const MAX_WALKING_TRIPS = 2;

/** Adds places in order while the visiting time stays within `budget` and there is room. */
function fill(candidates: Attraction[], maxStops: number, budget = DAY_VISIT_MINUTES): Attraction[] {
  const out: Attraction[] = [];
  let mins = 0;
  for (const a of candidates) {
    if (out.length >= maxStops) break;
    if (out.length >= 2 && mins + a.mins > budget) continue;
    out.push(a);
    mins += a.mins;
  }
  return out;
}

/** Highest tier first, then closest to the centre. */
const byImportance = (city: City) => (a: Attraction, b: Attraction) =>
  tierOfPlace(a) - tierOfPlace(b) || km(city.center, a) - km(city.center, b);

const weight = (a: Attraction) => 4 - tierOfPlace(a); // must-see 3, recommended 2, if you have time 1

function classic(near: Attraction[], city: City): Attraction[] {
  return fill([...near].sort(byImportance(city)), 7);
}

/** Museums and places of worship, preferring ones the classic trip does not already visit. */
function culture(near: Attraction[], city: City, taken: Attraction[]): Attraction[] {
  const isTaken = (a: Attraction) => taken.some((x) => x.id === a.id);
  const cultural = near
    .filter((a) => a.category === 'museum' || a.category === 'temple')
    .sort((a, b) => Number(isTaken(a)) - Number(isTaken(b)) || byImportance(city)(a, b));
  if (cultural.length < 3) return [];
  return fill(cultural, 6);
}

/** Starts at the best park (or landmark) and adds the places closest to it. */
function relaxed(near: Attraction[], city: City): Attraction[] {
  const sorted = [...near].sort(byImportance(city));
  const first = sorted.find((a) => a.category === 'park') ?? sorted.find((a) => a.category === 'landmark');
  if (!first) return [];
  const rest = near
    .filter((a) => a.id !== first.id && km(first, a) < 3)
    .sort((a, b) => Number(b.category === 'park') - Number(a.category === 'park') || km(first, a) - km(first, b));
  return fill([first, ...rest], 6, EASY_VISIT_MINUTES);
}

/** Grows a group of places from `seed`, each a short walk from one already in it. */
function walkingGroup(seed: Attraction, near: Attraction[], city: City): Attraction[] {
  const group = [seed];
  let mins = seed.mins;
  const pool = near.filter((a) => a.id !== seed.id && km(seed, a) <= WALK_RADIUS_KM);
  while (group.length < 6) {
    const next = pool
      .filter((a) => !group.includes(a) && mins + a.mins <= EASY_VISIT_MINUTES && group.some((g) => km(g, a) <= WALK_HOP_KM))
      .sort((a, b) => byImportance(city)(a, b))[0];
    if (!next) break;
    group.push(next);
    mins += next.mins;
  }
  return group;
}

/** The best walkable areas: groups of 3+ places, scored by how recommended their places are, far enough apart to differ. */
function walking(near: Attraction[], city: City): Attraction[][] {
  const groups = near
    .map((seed) => walkingGroup(seed, near, city))
    .filter((g) => g.length >= 3)
    .map((g) => ({ g, score: g.reduce((s, a) => s + weight(a), 0) }))
    .sort((a, b) => b.score - a.score || byImportance(city)(a.g[0], b.g[0]));
  const out: Attraction[][] = [];
  for (const { g } of groups) {
    if (out.length >= MAX_WALKING_TRIPS) break;
    // a second walk must be all new places, centred elsewhere
    const overlaps = out.some((o) => g.some((a) => o.includes(a)) || km(o[0], g[0]) < WALK_RADIUS_KM);
    if (!overlaps) out.push(g);
  }
  return out;
}

const sameStops = (a: Attraction[], b: Attraction[]) => a.length === b.length && a.every((x) => b.some((y) => y.id === x.id));

/** Up to three themed day trips plus up to two walking-only trips; fewer when the city has too few places. */
export function tripPresets(city: City, start?: RouteStart): TripPreset[] {
  const near = city.attractions.filter((a) => km(city.center, a) < DAY_TRIP_KM);
  const top = classic(near, city);
  const built: { kind: TripPresetKind; picked: Attraction[]; walk: boolean }[] = [
    { kind: 'classic', picked: top, walk: false },
    { kind: 'culture', picked: culture(near, city, top), walk: false },
    { kind: 'relaxed', picked: relaxed(near, city), walk: false },
    ...walking(near, city).map((picked) => ({ kind: 'walk' as const, picked, walk: true })),
  ];
  const presets: TripPreset[] = [];
  let walks = 0;
  for (const { kind, picked, walk } of built) {
    if (picked.length < 3 || presets.some((p) => p.walk === walk && sameStops(p.stops, picked))) continue;
    const plan = optimize(picked, city, { start, walk });
    const minutes = plan.stops.reduce((s, x) => s + x.leg.minutes + x.attraction.mins, 0);
    const area = walk ? [...picked].sort(byImportance(city))[0].short : undefined;
    presets.push({
      key: walk ? `walk${++walks}` : kind,
      kind,
      walk,
      area,
      stops: plan.stops.map((x) => x.attraction),
      minutes,
      walkKm: plan.walkKm,
      entry: plan.entry,
      currency: plan.currency,
    });
  }
  return presets;
}

/** True when the picked places are exactly this trip's stops, in any order, and the walking choice matches. */
export const isPresetPicked = (preset: TripPreset, picked: string[], walk: boolean) =>
  preset.walk === walk && preset.stops.length === picked.length && preset.stops.every((a) => picked.includes(a.id));
