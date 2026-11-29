// Live restaurants from Google Places. Google's terms do not allow keeping its answers, so nothing is cached.
// The default daily limit stays under the 1,000 free searches a month; raise it with PLACES_DAILY_LIMIT.
import { cors, fail, json, readJson } from '../_shared/http.ts';
import { envNumber, takeSlot, whoIsAsking } from '../_shared/db.ts';
import { FIELDS, googleBody, parsePlaces, readPlaces } from './places.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');
  const key = Deno.env.get('GOOGLE_MAPS_KEY');
  if (!key) return fail(503, 'not_configured');
  const request = parsePlaces(await readJson(req, 2000));
  if (!request) return fail(400, 'bad_request');
  try {
    const total = envNumber('PLACES_DAILY_LIMIT', 30);
    const allowed = await takeSlot('places', await whoIsAsking(req), { user: [5, 15], guest: [3, 6], guestsPerDay: Math.ceil(total / 2), totalPerDay: total });
    if (!allowed) return fail(429, 'rate_limited');
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS },
      body: JSON.stringify(googleBody(request)),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Google Places ${res.status}`);
    return json({ places: readPlaces(await res.json(), request) });
  } catch (err) {
    console.error('places failed', err instanceof Error ? err.message : err);
    return fail(502, 'upstream_error');
  }
});
