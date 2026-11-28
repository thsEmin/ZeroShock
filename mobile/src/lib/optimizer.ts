// Visit-order optimizer: nearest neighbour + 2-opt over estimated travel minutes.
// Real travel times come from the Google Routes API (computeRouteMatrix) once connected.
import { HOTEL, knownLegs, type Attraction, type Leg } from '../data/tokyo';

type Pt = { lat: number; lng: number };

function km(a: Pt, b: Pt) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Estimated door-to-door minutes: walk under 1.2 km, otherwise metro (~25 km/h + 8 min overhead). */
export function estimateLeg(from: Pt, to: Pt): Leg {
  const d = km(from, to);
  if (d < 1.2) return { mode: 'walk', minutes: Math.max(4, Math.round((d / 4.5) * 60)), fare: null };
  return {
    mode: 'transit',
    line: 'Metro',
    lineColor: '#CBD5E1',
    minutes: Math.round((d / 25) * 60 + 8),
    fare: { amount: d < 6 ? 180 : d < 11 ? 210 : 260, currency: 'JPY', approx: true },
  };
}

export function legBetween(fromId: string, from: Pt, to: Attraction): Leg {
  return knownLegs[`${fromId}>${to.id}`] ?? estimateLeg(from, to);
}

function routeMinutes(order: Attraction[]): number {
  let total = 0;
  let prevId = 'hotel';
  let prev: Pt = HOTEL;
  for (const a of order) {
    total += legBetween(prevId, prev, a).minutes;
    prevId = a.id;
    prev = a;
  }
  return total;
}

export type PlannedStop = { attraction: Attraction; leg: Leg; arrive: string; leave: string };
export type Plan = { stops: PlannedStop[]; savedMinutes: number; transportJpy: number; entryJpy: number; end: string };

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function optimize(selected: Attraction[], startMinutes = 9 * 60): Plan {
  // nearest neighbour from the hotel
  const left = [...selected];
  const order: Attraction[] = [];
  let cur: Pt = HOTEL;
  let curId = 'hotel';
  while (left.length) {
    left.sort((a, b) => legBetween(curId, cur, a).minutes - legBetween(curId, cur, b).minutes);
    const next = left.shift()!;
    order.push(next);
    cur = next;
    curId = next.id;
  }
  // 2-opt improvement
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < order.length - 1; i++) {
      for (let k = i + 1; k < order.length; k++) {
        const cand = [...order.slice(0, i), ...order.slice(i, k + 1).reverse(), ...order.slice(k + 1)];
        if (routeMinutes(cand) < routeMinutes(order)) {
          order.splice(0, order.length, ...cand);
          improved = true;
        }
      }
    }
  }

  let t = startMinutes;
  let prevId = 'hotel';
  let prev: Pt = HOTEL;
  let transportJpy = 0;
  let entryJpy = 0;
  const stops = order.map((a) => {
    const leg = legBetween(prevId, prev, a);
    t += leg.minutes;
    const arrive = clock(t);
    t += a.mins;
    transportJpy += leg.fare?.amount ?? 0;
    entryJpy += a.price.amount;
    prevId = a.id;
    prev = a;
    return { attraction: a, leg, arrive, leave: clock(t) };
  });

  const naive = routeMinutes(selected);
  return { stops, savedMinutes: Math.max(0, naive - routeMinutes(order)), transportJpy, entryJpy, end: clock(t) };
}
