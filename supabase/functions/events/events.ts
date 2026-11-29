// Checks the app's request and turns Ticketmaster's answer into what the app shows.
export type EventsRequest = { lat: number; lng: number; start: string; end: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

export function parseEvents(query: URLSearchParams, now = Date.now()): EventsRequest | null {
  const lat = Number(query.get('lat') ?? NaN);
  const lng = Number(query.get('lng') ?? NaN);
  const start = query.get('start') ?? '';
  const end = query.get('end') ?? '';
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180) || !DATE.test(start) || !DATE.test(end)) return null;
  const from = Date.parse(start);
  const to = Date.parse(end);
  if (Number.isNaN(from) || Number.isNaN(to) || to < from || to - from > 92 * DAY || to < now - DAY) return null;
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100, start, end };
}

export const cacheKey = (r: EventsRequest) => `tm:${r.lat},${r.lng}:${r.start}:${r.end}`;

export const ticketmasterUrl = (r: EventsRequest, key: string) =>
  'https://app.ticketmaster.com/discovery/v2/events.json?' + new URLSearchParams({
    apikey: key, latlong: `${r.lat},${r.lng}`, radius: '40', unit: 'km', size: '40', sort: 'date,asc',
    startDateTime: `${r.start}T00:00:00Z`, endDateTime: `${r.end}T23:59:59Z`,
  });

export type LiveEvent = {
  id: string; title: string; kind: 'concert' | 'sport' | 'arts' | 'film' | 'other'; start: string; end: string;
  venue?: string; url: string; image?: string; price?: { amount: number; max?: number; currency: string };
};

const KINDS: Record<string, LiveEvent['kind']> = { Music: 'concert', Sports: 'sport', 'Arts & Theatre': 'arts', Film: 'film' };
type TmEvent = {
  id?: string; name?: string; url?: string; dates?: { start?: { localDate?: string }; end?: { localDate?: string }; status?: { code?: string } };
  classifications?: { segment?: { name?: string } }[]; images?: { url?: string; ratio?: string; width?: number }[];
  priceRanges?: { min?: number; max?: number; currency?: string }[]; _embedded?: { venues?: { name?: string }[] };
};

export function readEvents(answer: unknown): LiveEvent[] {
  const list = (answer as { _embedded?: { events?: TmEvent[] } } | null)?._embedded?.events;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  return list.flatMap((e): LiveEvent[] => {
    const start = e.dates?.start?.localDate ?? '';
    const cancelled = e.dates?.status?.code === 'cancelled' || e.dates?.status?.code === 'canceled';
    if (!e.id || !e.name || !DATE.test(start) || !/^https:\/\//.test(e.url ?? '') || cancelled) return [];
    const same = `${e.name}|${start}`; // the same show is often listed once per ticket type
    if (seen.has(same)) return [];
    seen.add(same);
    const end = DATE.test(e.dates?.end?.localDate ?? '') ? e.dates!.end!.localDate! : start;
    const p = e.priceRanges?.[0];
    const image = e.images?.filter((i) => i.ratio === '16_9' && /^https:\/\//.test(i.url ?? '')).sort((a, b) => Math.abs((a.width ?? 0) - 640) - Math.abs((b.width ?? 0) - 640))[0]?.url;
    return [{
      id: `tm-${e.id}`, title: e.name, kind: KINDS[e.classifications?.[0]?.segment?.name ?? ''] ?? 'other', start, end: end < start ? start : end,
      venue: e._embedded?.venues?.[0]?.name, url: e.url!, image,
      price: p?.currency && typeof p.min === 'number' && p.min > 0 ? { amount: p.min, ...(p.max && p.max > p.min ? { max: p.max } : {}), currency: p.currency } : undefined,
    }];
  });
}
