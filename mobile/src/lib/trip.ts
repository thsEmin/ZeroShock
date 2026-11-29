import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');

/** Today on this device, as YYYY-MM-DD. */
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
/** Whole days from today to an ISO date (negative when it has passed). */
export const daysUntil = (iso: string, from = today()) => Math.round((Date.parse(iso) - Date.parse(from)) / DAY);
/** 2026-12-14 → 14.12.2026 */
export const showDate = (iso: string) => iso.split('-').reverse().join('.');

export type Flight = { flight_number: string; from_iata: string; to_iata: string; departs_on: string };

/** The next flight found in a forwarded ticket. */
export function useNextFlight(session: Session | null): Flight | null {
  const userId = session?.user.id;
  const [found, setFound] = useState<{ userId: string; flight: Flight | null } | null>(null);
  const load = useCallback(async () => {
    if (!supabase || !userId) return;
    const { data, error } = await supabase.from('flights').select('flight_number, from_iata, to_iata, departs_on')
      .eq('sends_alerts', true).gte('departs_on', today()).order('departs_on').limit(1).maybeSingle<Flight>();
    if (!error) setFound({ userId, flight: data });
  }, [userId]);
  useEffect(() => {
    // Loading starts after this render; the state changes when the answer arrives.
    const first = setTimeout(load, 0);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void load(); });
    return () => { clearTimeout(first); sub.remove(); };
  }, [load]);
  return found && found.userId === userId ? found.flight : null;
}

/** The address this person forwards tickets to; null until the mail domain is set up or for guests. */
export function useForwardAddress(session: Session | null): string | null {
  const domain = process.env.EXPO_PUBLIC_INBOUND_DOMAIN;
  const userId = session?.user.id;
  const [found, setFound] = useState<{ userId: string; token: string } | null>(null);
  useEffect(() => {
    if (!supabase || !userId || !domain) return;
    let cancelled = false;
    supabase.rpc('my_inbound_token').then(({ data, error }) => {
      if (!cancelled && !error && typeof data === 'string') setFound({ userId, token: data });
    });
    return () => { cancelled = true; };
  }, [userId, domain]);
  return domain && found && found.userId === userId ? `${found.token}@${domain}` : null;
}
