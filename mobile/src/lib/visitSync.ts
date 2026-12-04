// Keeps visits in Supabase for signed-in people, so badges follow them to other devices
// and show on their public profile. Guests keep everything on the device.
import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { earnedCountryBadges, type Visits } from '../data/countryBadges';
import type { TravelStamp } from '../data/badges';
import { useAppStore } from '../state/useAppStore';
import { supabase } from './supabase';

type Row = { kind: 'country' | 'place'; key: string; visited_at: string };

const toRows = (v: Visits): Row[] => [
  ...Object.entries(v.countries).map(([key, visited_at]): Row => ({ kind: 'country', key, visited_at })),
  ...Object.entries(v.places).map(([key, visited_at]): Row => ({ kind: 'place', key, visited_at })),
];

const fromRows = (rows: Row[]): Visits => {
  const v: Visits = { countries: {}, places: {} };
  for (const r of rows) (r.kind === 'country' ? v.countries : v.places)[r.key] = r.visited_at;
  return v;
};

/** Adds earned country badges and visited countries to the public profile without removing what is there. */
async function publish(userId: string) {
  if (!supabase) return;
  const { data } = await supabase.from('public_profiles').select('unlocked_badges, travel_history').eq('id', userId)
    .maybeSingle<{ unlocked_badges: string[] | null; travel_history: TravelStamp[] | null }>();
  if (!data) return;
  const { visits } = useAppStore.getState();
  const badges = [...new Set([...(data.unlocked_badges ?? []), ...earnedCountryBadges(visits).map((b) => b.id)])];
  const history = Array.isArray(data.travel_history) ? data.travel_history : [];
  const missing = Object.entries(visits.countries)
    .filter(([iso2]) => !history.some((t) => t.iso2 === iso2))
    .map(([iso2, at]): TravelStamp => ({ iso2, year: at.slice(0, 4) }));
  if (badges.length === (data.unlocked_badges ?? []).length && !missing.length) return;
  await supabase.from('public_profiles').update({ unlocked_badges: badges, travel_history: [...missing, ...history] }).eq('id', userId);
}

export function useVisitSync(session: Session | null) {
  const userId = session?.user.id;

  useEffect(() => {
    if (!supabase || !userId) return;
    const db = supabase;
    let cancelled = false;
    let stored: Set<string> | null = null; // what the server has; null until it has been read
    let busy = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const sync = async () => {
      if (busy || cancelled) return;
      busy = true;
      try {
        if (!stored) {
          const { data, error } = await db.from('user_visits').select('kind, key, visited_at').eq('user_id', userId);
          if (error || cancelled) return; // tried again on the next change or when the app returns
          const rows = data as Row[];
          useAppStore.getState().mergeVisits(fromRows(rows));
          stored = new Set(rows.map((r) => `${r.kind}:${r.key}`));
        }
        const news = toRows(useAppStore.getState().visits).filter((r) => !stored!.has(`${r.kind}:${r.key}`));
        if (news.length) {
          const { error } = await db.from('user_visits')
            .upsert(news.map((r) => ({ user_id: userId, ...r })), { onConflict: 'user_id,kind,key', ignoreDuplicates: true });
          if (error || cancelled) return;
          for (const r of news) stored.add(`${r.kind}:${r.key}`);
        }
        if (stored.size) await publish(userId);
      } catch {
        // offline: the visits stay on the device and go out later
      } finally {
        busy = false;
      }
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void sync(), 800);
    };
    void sync();

    const unsub = useAppStore.subscribe((s, prev) => { if (s.visits !== prev.visits) later(); });
    const focus = AppState.addEventListener('change', (status) => { if (status === 'active') later(); });
    return () => { cancelled = true; clearTimeout(timer); unsub(); focus.remove(); };
  }, [userId]);
}
