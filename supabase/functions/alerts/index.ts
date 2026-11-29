// Sends the alerts that are due. Called every 10 minutes by the database (see the alert_schedule migration).
import { fail, json, sameSecret } from '../_shared/http.ts';
import { db } from '../_shared/db.ts';
import { sendAlert } from '../_shared/push.ts';
import type { AlertKind } from '../_shared/alertText.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');
  if (!(await sameSecret(req.headers.get('x-cron-secret'), Deno.env.get('CRON_SECRET')))) return fail(401, 'unauthorized');
  const { data, error } = await db.rpc('take_due_alerts');
  if (error) {
    console.error('due alerts failed', error.message);
    return fail(500, 'internal_error');
  }
  const due = (data ?? []) as { kind: AlertKind; user_id: string; dest_iso2: string; lang: string }[];
  const results = await Promise.allSettled(due.map((a) => sendAlert(a.kind, a.user_id, a.dest_iso2, a.lang)));
  const failed = results.filter((r) => r.status === 'rejected');
  failed.forEach((r) => console.error('push failed', (r as PromiseRejectedResult).reason));
  return json({ due: due.length, failed: failed.length });
});
