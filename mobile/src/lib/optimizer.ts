// Visit-order optimizer: nearest neighbour + 2-opt over estimated travel minutes.
// Real travel times come from the Google Routes API (computeRouteMatrix) once connected.
import { transitFare, type City } from '../data/cities';
import { knownLegs, type Attraction, type Leg } from '../data/tokyo';

type Pt = { lat: number; lng: number };

function km(a: Pt, b: Pt) {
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

export function legBetween(fromId: string, from: Pt, to: Attraction, city: City): Leg {
  return (city.country === 'JP' ? knownLegs[`${fromId}>${to.id}`] : undefined) ?? estimateLeg(from, to, city);
}

function routeMinutes(order: Attraction[], city: City): number {
  let total = 0;
  let prevId = 'hotel';
  let prev: Pt = city.center;
  for (const a of order) {
    total += legBetween(prevId, prev, a, city).minutes;
    prevId = a.id;
    prev = a;
  }
  return total;
}

export type PlannedStop = { attraction: Attraction; leg: Leg; arrive: string; leave: string };
export type Plan = { stops: PlannedStop[]; savedMinutes: number; transport: number; entry: number; currency: string; end: string };

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function optimize(selected: Attraction[], city: City, startMinutes = 9 * 60): Plan {
  // nearest neighbour from the hotel (city centre)
  const left = [...selected];
  const order: Attraction[] = [];
  let cur: Pt = city.center;
  let curId = 'hotel';
  while (left.length) {
    left.sort((a, b) => legBetween(curId, cur, a, city).minutes - legBetween(curId, cur, b, city).minutes);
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
        if (routeMinutes(cand, city) < routeMinutes(order, city)) {
          order.splice(0, order.length, ...cand);
          improved = true;
        }
      }
    }
  }

  let t = startMinutes;
  let prevId = 'hotel';
  let prev: Pt = city.center;
  let transport = 0;
  let entry = 0;
  const stops = order.map((a) => {
    const leg = legBetween(prevId, prev, a, city);
    t += leg.minutes;
    const arrive = clock(t);
    t += a.mins;
    transport += leg.fare?.amount ?? 0;
    entry += a.price.amount;
    prevId = a.id;
    prev = a;
    return { attraction: a, leg, arrive, leave: clock(t) };
  });

  const naive = routeMinutes(selected, city);
  const currency = transitFare(city).currency;
  return { stops, savedMinutes: Math.max(0, naive - routeMinutes(order, city)), transport, entry, currency, end: clock(t) };
}
