// Real transit times, lines and fares from the Google Routes API, one call per leg. Answers are not stored.
// The default daily limit stays under the 10,000 free calls a month; raise it with TRANSIT_DAILY_LIMIT (in routes).
import { cors, fail, json, readJson } from '../_shared/http.ts';
import { envNumber, takeSlot, whoIsAsking } from '../_shared/db.ts';
import { departure, FIELDS, parseTransit, readLeg, routeBody } from './transit.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');
  const key = Deno.env.get('GOOGLE_MAPS_KEY');
  if (!key) return fail(503, 'not_configured');
  const request = parseTransit(await readJson(req, 4000));
  if (!request) return fail(400, 'bad_request');
  try {
    const total = envNumber('TRANSIT_DAILY_LIMIT', 30); // a route has up to 10 legs
    const allowed = await takeSlot('transit', await whoIsAsking(req), { user: [4, 15], guest: [2, 6], guestsPerDay: Math.ceil(total / 2), totalPerDay: total });
    if (!allowed) return fail(429, 'rate_limited');
  } catch (err) {
    console.error(err);
    return fail(500, 'internal_error');
  }
  const when = departure(request.date, request.points[0].lng);
  const legs = await Promise.all(request.points.slice(1).map(async (to, i) => {
    try {
      const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS },
        body: JSON.stringify(routeBody(request.points[i], to, when)),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Google Routes ${res.status}`);
      return readLeg(await res.json());
    } catch (err) {
      console.error('transit leg failed', err instanceof Error ? err.message : err);
      return null; // the app keeps its estimate for this leg
    }
  }));
  return json({ legs });
});
