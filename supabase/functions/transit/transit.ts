// Checks the app's request and turns Google's routes into legs the app shows.
type Point = { lat: number; lng: number };
export type TransitRequest = { points: Point[]; date: string };
export type LiveLeg = { mode: 'walk' | 'transit'; minutes: number; line?: string; lineColor?: string; stops?: number; fare: { amount: number; currency: string } | null };

export const MAX_POINTS = 11;
const DAY = 86_400_000;

export function parseTransit(body: unknown): TransitRequest | null {
  const b = body as { points?: unknown; date?: unknown } | null;
  if (!b || !Array.isArray(b.points) || b.points.length < 2 || b.points.length > MAX_POINTS) return null;
  const points: Point[] = [];
  for (const p of b.points as Record<string, unknown>[]) {
    if (typeof p?.lat !== 'number' || typeof p.lng !== 'number' || !(Math.abs(p.lat) <= 90) || !(Math.abs(p.lng) <= 180)) return null;
    points.push({ lat: p.lat, lng: p.lng });
  }
  if (typeof b.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.date) || Number.isNaN(Date.parse(b.date))) return null;
  return { points, date: b.date };
}

/**
 * About 10:00 local time on the trip date. Google only has timetables for the coming months,
 * so a date outside that range becomes the same weekday in the next two weeks.
 */
export function departure(date: string, lng: number, now = Date.now()): string {
  const at = Date.parse(`${date}T10:00:00Z`) - Math.round(lng / 15) * 3600_000;
  if (at > now && at < now + 80 * DAY) return new Date(at).toISOString();
  const weeks = Math.ceil((now + DAY - at) / (7 * DAY));
  return new Date(at + weeks * 7 * DAY).toISOString();
}

export const routeBody = (from: Point, to: Point, departureTime: string) => ({
  origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
  destination: { location: { latLng: { latitude: to.lat, longitude: to.lng } } },
  travelMode: 'TRANSIT', departureTime, languageCode: 'en',
});

export const FIELDS = 'routes.duration,routes.travelAdvisory.transitFare,routes.legs.steps.travelMode,routes.legs.steps.transitDetails';

type Step = { travelMode?: string; transitDetails?: { stopCount?: number; transitLine?: { name?: string; nameShort?: string; color?: string } } };
type Route = { duration?: string; travelAdvisory?: { transitFare?: { currencyCode?: string; units?: string; nanos?: number } }; legs?: { steps?: Step[] }[] };

/** The leg, or null when Google has no public transport for it (it has none for Japan). */
export function readLeg(answer: unknown): LiveLeg | null {
  const route = (answer as { routes?: Route[] } | null)?.routes?.[0];
  const seconds = Number(/^(\d+)s$/.exec(route?.duration ?? '')?.[1]);
  if (!route || !(seconds >= 0)) return null;
  const minutes = Math.max(1, Math.round(seconds / 60));
  const rides = (route.legs ?? []).flatMap((l) => l.steps ?? []).filter((s) => s.travelMode === 'TRANSIT' && s.transitDetails);
  if (!rides.length) return { mode: 'walk', minutes, fare: null };
  const lines = rides.map((r) => r.transitDetails!.transitLine).map((l) => l?.nameShort || l?.name).filter((n): n is string => !!n);
  const f = route.travelAdvisory?.transitFare;
  const amount = Number(f?.units ?? 0) + (f?.nanos ?? 0) / 1e9;
  const color = rides[0].transitDetails!.transitLine?.color;
  return {
    mode: 'transit', minutes, line: lines.slice(0, 3).join(' → ') || undefined,
    lineColor: color && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined,
    stops: rides.reduce((n, r) => n + (r.transitDetails!.stopCount ?? 0), 0) || undefined,
    fare: f?.currencyCode && amount > 0 ? { amount, currency: f.currencyCode } : null,
  };
}
