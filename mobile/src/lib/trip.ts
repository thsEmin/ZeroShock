import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

const pad = (n: number) => String(n).padStart(2, '0');

/** Today on this device, as YYYY-MM-DD. */
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
/** 2026-12-14 → 14.12.2026 */
export const showDate = (iso: string) => iso.split('-').reverse().join('.');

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
