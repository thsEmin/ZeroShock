import { createClient } from '@supabase/supabase-js';

const env = import.meta.env;
const url = env.VITE_SUPABASE_URL || env.EXPO_PUBLIC_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY || env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const configured = !!url && !!key;
// The public anon key only: every admin read and action is checked by the database (staff role) or
// by the `admin` edge function. The service-role key never belongs here.
export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  auth: { storageKey: 'zeroshock-admin', persistSession: true },
});

export type Role = 'admin' | 'moderator';

/** Runs a database function and throws its message on failure. */
export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** Ban, unban or delete an account (admins only), through the `admin` edge function. */
export async function adminAction(action: 'ban' | 'unban' | 'delete_account', userId: string, reason: string) {
  const { error } = await supabase.functions.invoke('admin', { body: { action, user_id: userId, reason } });
  if (error) {
    let message = error.message;
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) message = body.error;
    } catch {
      // keep the generic message
    }
    throw new Error(message);
  }
}

export type QueueItem = {
  target_type: 'post' | 'comment' | 'user' | 'dm';
  target_id: string;
  target_user_id: string | null;
  target_username: string;
  report_count: number;
  reasons: string[];
  details: string[];
  first_reported: string;
  last_reported: string;
  snapshot: Record<string, unknown> & { context?: { from: string; content: string; at: string }[] };
  is_hidden: boolean;
  still_exists: boolean;
  author_strikes: number;
  author_status: string;
};

export type UserRow = {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  status: 'active' | 'limited' | 'suspended' | 'banned';
  status_until: string | null;
  staff_role: Role | null;
  posts: number;
  comments: number;
  reports_against: number;
  strikes: number;
};

export type AuditRow = {
  id: number;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  target_user_id: string | null;
  reason: string;
  details: Record<string, unknown>;
  created_at: string;
};

export type Stats = {
  open_reports: number; open_items: number; hidden_items: number; users: number;
  signups_7d: number; limited: number; suspended: number; banned: number;
};
