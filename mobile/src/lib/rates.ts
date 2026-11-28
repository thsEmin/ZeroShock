import { useRates } from '../state/useRates';

const MAX_AGE = 6 * 3600_000;

/** Downloads exchange rates from the `fx` Edge Function. On any problem the last known rates stay in use. */
export async function refreshRates() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return;
  if (!useRates.persist.hasHydrated()) {
    await new Promise<void>((done) => {
      const off = useRates.persist.onFinishHydration(() => { off(); done(); });
    });
  }
  if (Date.now() - useRates.getState().updatedAt < MAX_AGE) return;
  try {
    const res = await fetch(`${url}/functions/v1/fx`, { headers: { apikey: key } });
    if (!res.ok) return;
    const body = await res.json();
    const rates: Record<string, number> = {};
    for (const [code, rate] of Object.entries(body?.rates ?? {})) {
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) rates[code] = rate;
    }
    const updatedAt = Date.parse(body?.updated_at);
    if (rates.USD && Number.isFinite(updatedAt)) useRates.setState({ rates, updatedAt });
  } catch {
    // Offline: keep the last known rates.
  }
}
