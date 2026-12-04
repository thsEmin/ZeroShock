// Visit-order optimizer: exact order (Held–Karp) up to 10 stops, nearest neighbour + 2-opt above, over estimated travel minutes.
// The order always uses estimates (asking Google for every pair would be costly); ./live then replaces
// the legs of the chosen order with real ones when live transit is on.
import { transitFare, type City } from '../data/cities';
import { convert } from '../data/money';
import { knownLegs, type Attraction, type Leg } from '../data/tokyo';

type Pt = { lat: number; lng: number };

export function km(a: Pt, b: Pt) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Estimated door-to-door minutes: walk under 1.2 km, otherwise metro (~25 km/h) or bus (~18 km/h) + 8 min overhead. */
export function estimateLeg(from: Pt, to: Pt, city: City): Leg {
  const d = km(from, to);
  if (d < 1.2) return { mode: 'walk', minutes: Math.max(4, Math.round((d / 4.5) * 60)), fare: null };
  const fare = transitFare(city);
  return {
    mode: 'transit',
    line: city.transit === 'metro' ? 'Metro' : 'Bus',
    lineColor: '#CBD5E1',
    minutes: Math.round((d / (city.transit === 'metro' ? 25 : 18)) * 60 + 8),
    fare: { ...fare, amount: d < 11 ? fare.amount : fare.amount * 2 },
  };
}

/** A leg on foot, whatever the distance. */
export function walkLeg(from: Pt, to: Pt): Leg {
  return { mode: 'walk', minutes: Math.max(4, Math.round((km(from, to) / 4.5) * 60)), fare: null };
}

/** In a walking route the first leg is walked too, unless the start is farther than this (then transport takes you to the first place). */
export const WALK_FROM_START_KM = 3;

export function legBetween(fromId: string, from: Pt, to: Attraction, city: City, walk = false): Leg {
  if (walk && (fromId !== 'hotel' && fromId !== 'here' ? true : km(from, to) <= WALK_FROM_START_KM)) return walkLeg(from, to);
  return (city.country === 'JP' ? knownLegs[`${fromId}>${to.id}`] : undefined) ?? estimateLeg(from, to, city);
}

/** Where a route begins: the traveller's position ('here') or the city centre ('hotel'). */
export type RouteStart = Pt & { id: string };
const centreOf = (city: City): RouteStart => ({ id: 'hotel', ...city.center });

function routeMinutes(order: Attraction[], city: City, start: RouteStart, walk: boolean): number {
  let total = 0;
  let prevId = start.id;
  let prev: Pt = start;
  for (const a of order) {
    total += legBetween(prevId, prev, a, city, walk).minutes;
    prevId = a.id;
    prev = a;
  }
  return total;
}

export type PlannedStop = { attraction: Attraction; leg: Leg; arrive: string; leave: string };
/** walkKm: straight-line kilometres covered on foot. */
export type Plan = { stops: PlannedStop[]; savedMinutes: number; transport: number; entry: number; currency: string; end: string; walkKm: number };

export type RouteOptions = {
  /** Where the route begins; the city centre by default. */
  start?: RouteStart;
  /** Walk every leg between places (no bus or metro). */
  walk?: boolean;
  /** Minutes after midnight the day starts; 09:00 by default. */
  startMinutes?: number;
  /** Real legs for the optimised order, one per stop; null keeps the estimate. */
  liveLegs?: (Leg | null)[];
};

const DAY = 24 * 60;
/** HH:MM; times after midnight are marked with the number of days later (01:10 +1). */
const clock = (m: number) =>
  `${String(Math.floor((m % DAY) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}${m >= DAY ? ` +${Math.floor(m / DAY)}` : ''}`;

/** Up to this many stops the order is found exactly; more fall back to nearest neighbour + 2-opt. */
const EXACT_MAX = 10;

/**
 * The visit order with the least travel time from `start`. It depends only on which places are chosen,
 * never on the order they were tapped in: the input is sorted by id first and ties keep the lower id.
 */
export function orderedStops(selected: Attraction[], city: City, { start = centreOf(city), walk = false }: RouteOptions = {}): Attraction[] {
  const places = [...new Map(selected.map((a) => [a.id, a])).values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const n = places.length;
  if (n < 2) return places;
  // cost[i][j]: minutes from i to place j; row n is the start
  const cost = [...places, start].map((from) => places.map((to) => (from.id === to.id ? 0 : legBetween(from.id, from, to, city, walk).minutes)));
  return n <= EXACT_MAX ? exactOrder(places, cost) : heuristicOrder(places, cost);
}

/** Held–Karp: shortest open path from the start through every place (2^n · n² steps, instant for n ≤ 10). */
function exactOrder(places: Attraction[], cost: number[][]): Attraction[] {
  const n = places.length;
  const full = (1 << n) - 1;
  const best = new Float64Array((1 << n) * n).fill(Infinity);
  const prev = new Int8Array((1 << n) * n).fill(-1);
  for (let j = 0; j < n; j++) best[(1 << j) * n + j] = cost[n][j];
  for (let mask = 1; mask <= full; mask++) {
    for (let j = 0; j < n; j++) {
      const here = best[mask * n + j];
      if (!(mask & (1 << j)) || here === Infinity) continue;
      for (let k = 0; k < n; k++) {
        if (mask & (1 << k)) continue;
        const next = mask | (1 << k);
        const total = here + cost[j][k];
        if (total < best[next * n + k]) {
          best[next * n + k] = total;
          prev[next * n + k] = j;
        }
      }
    }
  }
  let last = 0;
  for (let j = 1; j < n; j++) if (best[full * n + j] < best[full * n + last]) last = j;
  const order: number[] = [];
  for (let mask = full, j = last; j >= 0; ) {
    order.unshift(j);
    const p = prev[mask * n + j];
    mask &= ~(1 << j);
    j = p;
  }
  return order.map((i) => places[i]);
}

function heuristicOrder(places: Attraction[], cost: number[][]): Attraction[] {
  const n = places.length;
  const pathCost = (o: number[]) => o.reduce((s, j, i) => s + cost[i === 0 ? n : o[i - 1]][j], 0);
  const left = places.map((_, i) => i);
  const order: number[] = [];
  let cur = n;
  while (left.length) {
    let pickAt = 0;
    for (let i = 1; i < left.length; i++) if (cost[cur][left[i]] < cost[cur][left[pickAt]]) pickAt = i;
    cur = left.splice(pickAt, 1)[0];
    order.push(cur);
  }
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < n - 1; i++) {
      for (let k = i + 1; k < n; k++) {
        const cand = [...order.slice(0, i), ...order.slice(i, k + 1).reverse(), ...order.slice(k + 1)];
        if (pathCost(cand) < pathCost(order)) {
          order.splice(0, n, ...cand);
          improved = true;
        }
      }
    }
  }
  return order.map((i) => places[i]);
}

export function optimize(selected: Attraction[], city: City, { start = centreOf(city), walk = false, startMinutes = 9 * 60, liveLegs }: RouteOptions = {}): Plan {
  const order = orderedStops(selected, city, { start, walk });
  const currency = transitFare(city).currency;
  let t = startMinutes;
  let prevId = start.id;
  let prev: Pt = start;
  let transport = 0;
  let entry = 0;
  let walkKm = 0;
  const stops = order.map((a, i) => {
    const leg = liveLegs?.[i] ?? legBetween(prevId, prev, a, city, walk);
    if (leg.mode === 'walk') walkKm += km(prev, a);
    t += leg.minutes;
    const arrive = clock(t);
    t += a.mins;
    if (leg.fare) transport += leg.fare.currency === currency ? leg.fare.amount : convert(leg.fare.amount, leg.fare.currency, currency) || 0;
    entry += a.price.amount;
    prevId = a.id;
    prev = a;
    return { attraction: a, leg, arrive, leave: clock(t) };
  });

  const naive = routeMinutes(selected, city, start, walk);
  return { stops, savedMinutes: Math.max(0, naive - routeMinutes(order, city, start, walk)), transport, entry, currency, end: clock(t), walkKm };
}
