// Exchange rates for the app, cached in `fx_rates` and refreshed at most every 6 hours.
// Source: the free Exchange Rate API (no key; the app shows its required credit in Profile).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { pickRates } from './rates.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, accept',
};
const SOURCE = 'https://open.er-api.com/v6/latest/USD';
const MAX_AGE = 6 * 3600_000;
const RETRY_AFTER = 20 * 60_000; // the provider blocks for 20 minutes when it is called too often

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const age = (time: string | null | undefined) => (time ? Date.now() - Date.parse(time) : Infinity);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'GET') return Response.json({ error: 'method_not_allowed' }, { status: 405, headers: cors });

  const { data: row, error } = await db.from('fx_rates').select('rates, updated_at, attempted_at').eq('base', 'USD').maybeSingle();
  // Without the cache we can't tell when we last asked, so don't call the provider.
  if (error) {
    console.error('fx cache read failed', error.message);
    return Response.json({ error: 'unavailable' }, { status: 503, headers: cors });
  }
  let rates: Record<string, number> = row?.rates ?? {};
  let updatedAt: string | null = row?.updated_at ?? null;

  if (age(updatedAt) > MAX_AGE && age(row?.attempted_at) > RETRY_AFTER) {
    const now = new Date().toISOString();
    const { error: markError } = await db.from('fx_rates').upsert({ base: 'USD', attempted_at: now });
    if (markError) console.error('fx cache write failed', markError.message);
    else {
      try {
        const res = await fetch(SOURCE, { signal: AbortSignal.timeout(8000) });
        const fresh = res.ok ? pickRates(await res.json()) : null;
        if (!fresh) throw new Error(`unusable provider answer (${res.status})`);
        rates = fresh;
        updatedAt = now;
        const { error: saveError } = await db.from('fx_rates').upsert({ base: 'USD', rates, updated_at: now, attempted_at: now });
        if (saveError) console.error('fx cache write failed', saveError.message);
      } catch (err) {
        console.error('fx refresh failed', err); // keep serving the last good rates
      }
    }
  }

  if (!updatedAt) return Response.json({ error: 'unavailable' }, { status: 503, headers: cors });
  return Response.json({ base: 'USD', rates, updated_at: updatedAt }, { headers: { ...cors, 'Cache-Control': 'public, max-age=3600' } });
});
