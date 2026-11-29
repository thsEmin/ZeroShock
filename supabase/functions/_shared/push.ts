// Push notifications through Expo's push service.
import { db } from './db.ts';
import { alertText, type AlertKind } from './alertText.ts';

export async function sendAlert(kind: AlertKind, userId: string, destIso2: string, lang: string) {
  const { data: rows, error } = await db.from('push_tokens').select('token').eq('user_id', userId);
  if (error) throw new Error(`push tokens: ${error.message}`);
  if (!rows?.length) return;
  const { title, body } = alertText(kind, destIso2, lang);
  const accessToken = Deno.env.get('EXPO_ACCESS_TOKEN'); // only when "enhanced security" is on in Expo
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    body: JSON.stringify(rows.map((r) => ({ to: r.token, title, body, sound: 'default', channelId: 'trips', data: { url: '/culture' } }))),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`push service ${res.status}`);
  const { data: tickets } = await res.json() as { data?: { status: string; details?: { error?: string } }[] };
  const gone = (tickets ?? []).flatMap((t, i) => (t.details?.error === 'DeviceNotRegistered' ? [rows[i].token] : []));
  if (gone.length) await db.from('push_tokens').delete().in('token', gone);
}
