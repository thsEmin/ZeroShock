// Live events from Ticketmaster (free key), kept for 6 hours per city and dates.
import { cors, fail, json } from '../_shared/http.ts';
import { db, envNumber, takeSlot, whoIsAsking } from '../_shared/db.ts';
import { cacheKey, parseEvents, readEvents, ticketmasterUrl, type LiveEvent } from './events.ts';

const MAX_AGE = 6 * 3600_000;
const answer = (events: LiveEvent[]) => json({ events }, 200, { 'Cache-Control': 'public, max-age=1800' });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'GET') return fail(405, 'method_not_allowed');
  const key = Deno.env.get('TICKETMASTER_KEY');
  if (!key) return fail(503, 'not_configured');
  const request = parseEvents(new URL(req.url).searchParams);
  if (!request) return fail(400, 'bad_request');
  try {
    const { data: hit } = await db.from('live_cache').select('data, fetched_at').eq('key', cacheKey(request)).maybeSingle();
    if (hit && Date.now() - Date.parse(hit.fetched_at) < MAX_AGE) return answer(hit.data);
    const total = envNumber('EVENTS_DAILY_LIMIT', 4000);
    const allowed = await takeSlot('events', await whoIsAsking(req), { user: [10, 100], guest: [6, 40], guestsPerDay: Math.ceil(total / 2), totalPerDay: total });
    if (!allowed) return hit ? answer(hit.data) : fail(429, 'rate_limited');
    const res = await fetch(ticketmasterUrl(request, key), { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      console.error('Ticketmaster', res.status);
      return hit ? answer(hit.data) : fail(502, 'upstream_error');
    }
    const events = readEvents(await res.json());
    const { error } = await db.from('live_cache').upsert({ key: cacheKey(request), data: events, fetched_at: new Date().toISOString() });
    if (error) console.error('event cache write failed', error.message);
    else if (Math.random() < 0.02) await db.from('live_cache').delete().lt('fetched_at', new Date(Date.now() - 2 * 86_400_000).toISOString());
    return answer(events);
  } catch (err) {
    // Not the error itself: a failed fetch can carry the address, and the key is in it.
    console.error('events failed', err instanceof Error ? err.name : 'unknown');
    return fail(502, 'upstream_error');
  }
});
