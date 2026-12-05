import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { useAppStore } from '../state/useAppStore';

// A session can also end without signOut(): an expired login, or signing out in another tab. Either way
// that person's likes, saves and profile must not carry over to a guest or to the next account.
supabase?.auth.onAuthStateChange((event) => {
  if (event !== 'SIGNED_OUT') return;
  const forget = () => useAppStore.getState().resetUser();
  if (useAppStore.persist.hasHydrated()) return forget();
  const unsubscribe = useAppStore.persist.onFinishHydration(() => {
    unsubscribe();
    forget();
  });
});

/** Current Supabase session; `loading` stays true until the stored session is read. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!supabase);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return { session, loading };
}
