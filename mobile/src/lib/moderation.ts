// Reporting posts, comments and messages, and the signed-in account's moderation status.
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type ReportTarget = 'post' | 'comment' | 'dm';
export type ReportReason = 'spam' | 'harassment' | 'hate' | 'sexual' | 'violence' | 'scam' | 'other';
export type ReportResult = 'ok' | 'duplicate' | 'limit' | 'failed';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Only items stored on the server can be reported (not bundled samples or unsent local ones). */
export const isReportable = (id: string | undefined | null): id is string => !!id && UUID.test(id);

/** Sends a report. The server keeps a copy of the content so deleting it afterwards does not erase it. */
export async function submitReport(
  type: ReportTarget,
  id: string,
  reason: ReportReason,
  details: string,
  session: Session | null,
): Promise<ReportResult> {
  if (!supabase || !session || !isReportable(id)) return 'failed';
  try {
    const { data, error } = await supabase.rpc('submit_report', {
      p_type: type, p_id: id, p_reason: reason, p_details: details.trim().slice(0, 500),
    });
    if (error) return /report_limit/.test(error.message) ? 'limit' : 'failed';
    return data === 'duplicate' ? 'duplicate' : 'ok';
  } catch {
    return 'failed';
  }
}

export type AccountStatus = { status: 'active' | 'limited' | 'suspended' | 'banned'; until: string | null; reason: string };
const ACTIVE: AccountStatus = { status: 'active', until: null, reason: '' };

/** The signed-in account's current limit, if any. Checked when the session changes and every 5 minutes. */
export function useAccountStatus(session: Session | null): AccountStatus {
  const userId = session?.user.id;
  const [loaded, setLoaded] = useState<{ userId: string; status: AccountStatus } | null>(null);
  useEffect(() => {
    if (!supabase || !userId) return;
    const db = supabase;
    let alive = true;
    const load = async () => {
      try {
        const { data, error } = await db.rpc('my_account_status');
        const row = Array.isArray(data) ? data[0] : data;
        if (!alive || error || !row) return;
        setLoaded({ userId, status: { status: row.status ?? 'active', until: row.until ?? null, reason: row.reason ?? '' } });
      } catch {
        // Not migrated yet or offline: treat as active; the server still enforces limits.
      }
    };
    void load();
    const timer = setInterval(load, 5 * 60_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [userId]);
  // Another account's answer never shows after switching accounts.
  return loaded && loaded.userId === userId ? loaded.status : ACTIVE;
}
