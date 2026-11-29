// Checks the app's request and turns Google's answer into what the app shows.
export type PlacesRequest = { lat: number; lng: number; query: string; lang: 'az' | 'en' | 'ru'; diets: string[] };

const DIETS: Record<string, string> = { halal: 'halal', vegetarian: 'vegetarian', vegan: 'vegan', gluten_free: 'gluten free' };
const isPoint = (lat: unknown, lng: unknown) =>
  typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

export function parsePlaces(body: unknown): PlacesRequest | null {
  const b = body as Record<string, unknown> | null;
  if (!b || !isPoint(b.lat, b.lng) || !['az', 'en', 'ru'].includes(b.lang as string)) return null;
  if (typeof b.query !== 'string' || !/^[\p{L}\p{M} &'’-]{2,40}$/u.test(b.query)) return null;
  const diets = Array.isArray(b.diets) ? b.diets.filter((d): d is string => typeof d === 'string' && Object.hasOwn(DIETS, d)).slice(0, 4) : [];
  return { lat: b.lat as number, lng: b.lng as number, query: b.query.trim(), lang: b.lang as PlacesRequest['lang'], diets };
}

export const googleBody = (r: PlacesRequest) => ({
  textQuery: [...r.diets.map((d) => DIETS[d]), r.query, 'restaurant'].join(' '),
  languageCode: r.lang,
  pageSize: 15,
  locationBias: { circle: { center: { latitude: r.lat, longitude: r.lng }, radius: 8000 } },
});

export const FIELDS = [
  'id', 'displayName', 'primaryTypeDisplayName', 'shortFormattedAddress', 'location', 'rating', 'userRatingCount',
  'currentOpeningHours.openNow', 'websiteUri', 'googleMapsUri', 'priceRange', 'businessStatus',
].map((f) => `places.${f}`).join(',');

export type Place = {
  id: string; name: string; kind: string; area?: string; distanceM: number; rating?: number; reviews?: number;
  openNow?: boolean; website: string; price?: { amount: number; max?: number; currency: string };
};

function meters(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = Math.PI / 180;
  const s = Math.sin(((bLat - aLat) * rad) / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLng - aLng) * rad) / 2) ** 2;
  return Math.round(2 * 6_371_000 * Math.asin(Math.sqrt(s)));
}

type GoogleMoney = { currencyCode?: string; units?: string };
type GooglePlace = {
  id?: string; displayName?: { text?: string }; primaryTypeDisplayName?: { text?: string }; shortFormattedAddress?: string;
  location?: { latitude?: number; longitude?: number }; rating?: number; userRatingCount?: number; currentOpeningHours?: { openNow?: boolean };
  websiteUri?: string; googleMapsUri?: string; priceRange?: { startPrice?: GoogleMoney; endPrice?: GoogleMoney }; businessStatus?: string;
};

const https = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : undefined);

export function readPlaces(answer: unknown, from: { lat: number; lng: number }): Place[] {
  const list = (answer as { places?: GooglePlace[] } | null)?.places;
  if (!Array.isArray(list)) return [];
  return list.flatMap((p): Place[] => {
    const website = https(p.websiteUri) ?? https(p.googleMapsUri);
    const { latitude, longitude } = p.location ?? {};
    if (!p.id || !p.displayName?.text || !website || !isPoint(latitude, longitude)) return [];
    if (p.businessStatus && p.businessStatus !== 'OPERATIONAL') return [];
    const low = p.priceRange?.startPrice;
    const amount = Number(low?.units);
    const max = Number(p.priceRange?.endPrice?.units);
    return [{
      id: p.id, name: p.displayName.text, kind: p.primaryTypeDisplayName?.text ?? '', area: p.shortFormattedAddress,
      distanceM: meters(from.lat, from.lng, latitude!, longitude!),
      rating: p.rating, reviews: p.userRatingCount, openNow: p.currentOpeningHours?.openNow, website,
      price: low?.currencyCode && amount > 0 ? { amount, ...(max > amount ? { max } : {}), currency: low.currencyCode } : undefined,
    }];
  });
}
