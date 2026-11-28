import { useEffect, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { useAppStore } from '../state/useAppStore';

type Row = {
  id: string;
  language: 'az' | 'en' | 'ru';
  home_iso2: string;
  dest_iso2: string;
  traveler_type: 'tourist' | 'student' | 'expat';
  diets: string[];
  saved: { restaurants: string[]; events: string[]; routes: string[] } | null;
};

const toRow = (id: string): Row => {
  const s = useAppStore.getState();
  return { id, language: s.language, home_iso2: s.homeIso2, dest_iso2: s.destIso2, traveler_type: s.travelerType, diets: s.diets, saved: s.saved };
};

/**
 * Keeps profile choices in Supabase so they follow the user to other devices.
 * On sign-in: loads the stored profile (or creates it from local choices),
 * then saves every later change (debounced). Does nothing for guests or without Supabase.
 */
export function useProfileSync(session: Session | null) {
  const userId = session?.user.id;
  const loaded = useRef<string | null>(null);

  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    loaded.current = null;

    // Nothing is saved until the stored profile has been read: otherwise a failed
    // read would let this device's defaults overwrite it.
    const load = async (attempt = 0) => {
      const again = () => {
        if (!cancelled) retry = setTimeout(() => load(attempt + 1), Math.min(60_000, 2000 * 2 ** attempt));
      };
      const { data, error } = await supabase!.from('profiles').select('*').eq('id', userId).maybeSingle<Row>();
      if (cancelled) return;
      if (error) return again();
      if (data) {
        useAppStore.getState().applyRemote({
          language: data.language, homeIso2: data.home_iso2, destIso2: data.dest_iso2,
          travelerType: data.traveler_type, diets: data.diets as never,
          ...(data.saved ? { saved: data.saved } : {}),
        });
      } else {
        const { error: insertError } = await supabase!.from('profiles').insert(toRow(userId));
        if (cancelled) return;
        if (insertError) return again();
      }
      loaded.current = userId;
    };
    load();

    const unsub = useAppStore.subscribe((state, prev) => {
      if (loaded.current !== userId) return;
      const changed =
        state.language !== prev.language || state.homeIso2 !== prev.homeIso2 || state.destIso2 !== prev.destIso2 ||
        state.travelerType !== prev.travelerType || state.diets !== prev.diets || state.saved !== prev.saved;
      if (!changed) return;
      clearTimeout(timer);
      timer = setTimeout(() => { supabase?.from('profiles').upsert(toRow(userId)).then(({ error }) => { if (error) console.warn('Profile was not saved:', error.message); }); }, 800);
    });

    return () => { cancelled = true; clearTimeout(timer); clearTimeout(retry); unsub(); };
  }, [userId]);
}
