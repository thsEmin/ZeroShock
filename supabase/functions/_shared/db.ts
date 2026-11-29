// The server's database client, who is calling, and the rate limiter.
import { createClient } from 'npm:@supabase/supabase-js@2';

export const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

/** The signed-in user's id, or null. */
export async function signedInUser(req: Request): Promise<string | null> {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token || token.split('.').length !== 3) return null; // publishable keys are not JWTs
  const { data } = await db.auth.getUser(token);
  return data.user?.id ?? null;
}

export type Caller = { id: string; kind: 'user' | 'guest' };

/** The signed-in user, or a hash of the caller's IP address for guests. */
export async function whoIsAsking(req: Request): Promise<Caller> {
  const user = await signedInUser(req);
  if (user) return { id: `u:${user}`, kind: 'user' };
  // Supabase's gateway replaces any x-forwarded-for the caller sends (checked on 29 Nov 2026).
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const salted = new TextEncoder().encode(`${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}:${ip}`);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', salted));
  return { id: 'g:' + Array.from(digest.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join(''), kind: 'guest' };
}

/** [per minute, per day] for one person, per day for all guests, per day for everyone. */
export type Limits = { user: [number, number]; guest: [number, number]; guestsPerDay: number; totalPerDay: number };

/** Counts one request. False when a limit is reached. */
export async function takeSlot(scope: string, who: Caller, limits: Limits): Promise<boolean> {
  const [perMinute, perDay] = limits[who.kind];
  const { data, error } = await db.rpc('take_slot', {
    p_scope: scope, p_who: who.id, p_per_minute: perMinute, p_per_day: perDay,
    p_group: who.kind, p_group_per_day: who.kind === 'guest' ? limits.guestsPerDay : limits.totalPerDay,
    p_total_per_day: limits.totalPerDay,
  });
  if (error) throw new Error(`rate limit check failed: ${error.message}`);
  if (data === 'group' || data === 'total') console.error(`${scope}: daily limit reached (${data})`);
  return !data;
}

export const envNumber = (name: string, fallback: number) => Number(Deno.env.get(name)) || fallback;
