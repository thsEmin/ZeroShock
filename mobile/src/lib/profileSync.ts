import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { resumeFrozenAccount } from './auth';
import { useAppStore } from '../state/useAppStore';

type Store = ReturnType<typeof useAppStore.getState>;
type Row = {
  full_name?: string | null;
  language: Store['language'];
  home_iso2: string;
  dest_iso2: string;
  traveler_type: Store['travelerType'];
  diets: Store['diets'];
  saved: Store['saved'];
  trip_start: string | null;
  trip_end: string | null;
  sync: Store['sync'];
  alerts: Store['alerts'];
};

const sessionFullName = (session: Session | null): string | null => {
  const raw =
    (session?.user.user_metadata?.full_name as string | undefined) ||
    (session?.user.user_metadata?.name as string | undefined);
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
};

const toRow = (s: Store): Row => ({
  language: s.language, home_iso2: s.homeIso2, dest_iso2: s.destIso2, traveler_type: s.travelerType, diets: s.diets, saved: s.saved,
  trip_start: s.trip.start, trip_end: s.trip.end, sync: s.sync, alerts: s.alerts,
});

const apply = (r: Row) => useAppStore.getState().applyRemote({
  language: r.language, homeIso2: r.home_iso2, destIso2: r.dest_iso2, travelerType: r.traveler_type, diets: r.diets,
  ...(r.saved ? { saved: r.saved } : {}),
  ...(r.trip_start && r.trip_end ? { trip: { start: r.trip_start, end: r.trip_end } } : {}),
  ...(r.sync ? { sync: r.sync } : {}),
  ...(r.alerts ? { alerts: r.alerts } : {}),
});

/**
 * Keeps profile choices in Supabase so they follow the user to other devices.
 * On sign-in: loads the stored profile (or creates it from local choices), then saves every later
 * change (debounced, changed fields only, so a trip found in a forwarded ticket is not overwritten).
 * Reloads when the app comes back to the front. Does nothing for guests or without Supabase.
 */
export function useProfileSync(session: Session | null) {
  const userId = session?.user.id;
  const fullName = sessionFullName(session);

  useEffect(() => {
    if (!supabase || !userId) return;
    const db = supabase;
    let cancelled = false;
    let loaded = false;
    let applying = false; // changes that came from the server are not sent back
    let pending: Partial<Row> = {};
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const load = async (attempt = 0): Promise<void> => {
      const { data, error } = await db.from('profiles').select('*').eq('id', userId).maybeSingle<Row>();
      if (cancelled) return;
      let failed = !!error;
      if (data) {
        if (Object.keys(pending).length) return; // a local change is on its way
        applying = true;
        apply(data);
        applying = false;
        if (!data.full_name && fullName) {
          void db.from('profiles').update({ full_name: fullName }).eq('id', userId);
        }
      } else if (!error) {
        const { error: insertError } = await db
          .from('profiles')
          .upsert(
            { id: userId, ...(fullName ? { full_name: fullName } : {}), ...toRow(useAppStore.getState()) },
            { onConflict: 'id', ignoreDuplicates: true },
          );
        if (cancelled) return;
        failed = !!insertError;
      }
      // Nothing is saved until the stored profile has been read: otherwise a failed
      // read would let this device's defaults overwrite it.
      if (failed) retry = setTimeout(() => void load(attempt + 1), Math.min(60_000, 2000 * 2 ** attempt));
      else loaded = true;
    };
    void resumeFrozenAccount().then(() => load());

    const save = async () => {
      const sent = pending;
      pending = {};
      const { error } = await db.from('profiles').update(sent).eq('id', userId);
      if (!error || cancelled) return;
      console.warn('Profile was not saved:', error.message);
      pending = { ...sent, ...pending }; // goes out with the next change or when the app is reopened
    };

    const unsub = useAppStore.subscribe((state, prev) => {
      if (!loaded || applying || cancelled) return;
      const now = toRow(state);
      const before = toRow(prev);
      const changed = (Object.keys(now) as (keyof Row)[]).filter((k) => now[k] !== before[k]);
      // The two trip dates always travel together.
      if (changed.includes('trip_start') || changed.includes('trip_end')) changed.push('trip_start', 'trip_end');
      if (!changed.length) return;
      pending = { ...pending, ...Object.fromEntries(changed.map((k) => [k, now[k]])) };
      clearTimeout(timer);
      timer = setTimeout(() => void save(), 800);
    });

    const focus = AppState.addEventListener('change', (status) => {
      if (status !== 'active' || !loaded) return;
      if (Object.keys(pending).length) void save();
      else void load();
    });

    return () => { cancelled = true; clearTimeout(timer); clearTimeout(retry); unsub(); focus.remove(); };
  }, [userId, fullName]);
}
