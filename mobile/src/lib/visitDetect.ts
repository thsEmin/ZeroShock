// Works out, from one position, which country and which listed places the traveller is at.
// Pure and offline: the position itself is never stored or sent anywhere from here.
import { allVisitPlaces } from '../data/countryBadges';
import { countries } from '../data/countries';
import { km } from './optimizer';

export type Fix = { lat: number; lng: number; accuracy: number | null };
export type Detection = { country: string | null; places: string[] };

/** Without a geocoder, being this close to a listed place counts as being in its country. */
const NEAR_COUNTRY_KM = 50;
/** A rough position (Wi-Fi, desktop browser) is still good enough for the country. */
const COUNTRY_ACCURACY_M = 20_000;
/** Places need a precise position; restaurants stand close together, so they need an even better one. */
const SIGHT_ACCURACY_M = 100;
const RESTAURANT_ACCURACY_M = 50;

/**
 * `geocoded` is the country code from the phone's own geocoder, when there is one; it wins over the
 * nearest-place guess (which only covers the areas around listed places).
 */
export function detectVisit(fix: Fix, geocoded?: string | null): Detection {
  const accuracy = fix.accuracy ?? Infinity;
  let nearest: { country: string; km: number } | null = null;
  const places: { id: string; country: string }[] = [];
  for (const { country, place } of allVisitPlaces) {
    // Quick skip: more than ~1° of latitude is over 100 km away.
    if (Math.abs(place.lat - fix.lat) > 1) continue;
    const d = km(fix, place);
    if (d <= NEAR_COUNTRY_KM && (!nearest || d < nearest.km)) nearest = { country, km: d };
    const needed = place.kind === 'restaurant' ? RESTAURANT_ACCURACY_M : SIGHT_ACCURACY_M;
    if (accuracy <= needed && d * 1000 <= place.radius) places.push({ id: place.id, country });
  }
  const code = geocoded?.toUpperCase();
  const guess = accuracy <= COUNTRY_ACCURACY_M ? nearest?.country ?? null : null;
  const country = code ? (countries.some((c) => c.code === code) ? code : null) : guess;
  // A place across a border from where the geocoder says we are is not counted.
  return { country, places: places.filter((p) => !code || p.country === code).map((p) => p.id) };
}
