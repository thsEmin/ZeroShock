// Checks what the admin panel asks the `admin` function to do.
export type AdminAction =
  | { action: 'ban' | 'unban'; userId: string; reason: string }
  | { action: 'delete_account'; userId: string; reason: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseAdminAction(body: unknown): AdminAction | null {
  if (!body || typeof body !== 'object') return null;
  const { action, user_id, reason } = body as Record<string, unknown>;
  if (action !== 'ban' && action !== 'unban' && action !== 'delete_account') return null;
  if (typeof user_id !== 'string' || !UUID.test(user_id)) return null;
  if (reason !== undefined && typeof reason !== 'string') return null;
  const why = (reason ?? '').trim().slice(0, 500);
  // Bans and deletions need a reason for the audit log.
  if (action !== 'unban' && !why) return null;
  return { action, userId: user_id.toLowerCase(), reason: why };
}
