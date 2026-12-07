// Admin actions that need the Auth admin API: ban or unban sign-in, and delete an account.
// Only admins (public.staff_members.role = 'admin') may call it. Everything else the admin panel
// does goes through the mod_* database functions, which check the role themselves.
import { cors, fail, json, readJson } from '../_shared/http.ts';
import { db, signedInUser } from '../_shared/db.ts';
import { parseAdminAction } from './validate.ts';

// Supabase has no "forever"; 100 years is the usual stand-in.
const BAN_FOREVER = '876000h';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');

  const me = await signedInUser(req);
  if (!me) return fail(401, 'not_signed_in');
  const { data: staff } = await db.from('staff_members').select('role').eq('user_id', me).maybeSingle();
  if (staff?.role !== 'admin') return fail(403, 'not_allowed');

  const input = parseAdminAction(await readJson(req, 4_000));
  if (!input) return fail(400, 'bad_request');
  if (input.userId === me) return fail(400, 'not_on_yourself');
  const { data: targetStaff } = await db.from('staff_members').select('role').eq('user_id', input.userId).maybeSingle();
  if (targetStaff) return fail(400, 'target_is_staff');

  if (input.action === 'delete_account') {
    // Logged first: once the account is gone nothing else is left to say who removed it.
    await db.rpc('log_action', {
      p_actor: me, p_action: 'delete_account', p_type: 'user', p_id: input.userId,
      p_user: input.userId, p_reason: input.reason, p_details: {},
    });
    const { error } = await db.auth.admin.deleteUser(input.userId);
    if (error) {
      console.error('admin delete failed', error.message);
      return fail(500, 'internal_error');
    }
    return json({ ok: true });
  }

  const banned = input.action === 'ban';
  const { error: authError } = await db.auth.admin.updateUserById(input.userId, { ban_duration: banned ? BAN_FOREVER : 'none' });
  if (authError) {
    console.error('admin ban failed', authError.message);
    return fail(authError.status === 404 ? 404 : 500, authError.status === 404 ? 'not_found' : 'internal_error');
  }
  const { error } = await db.rpc('mod_apply_ban', { p_actor: me, p_user: input.userId, p_banned: banned, p_reason: input.reason });
  if (error) {
    console.error('mod_apply_ban failed', error.message);
    return fail(500, 'internal_error');
  }
  // A banned person's access token may work until it expires (up to an hour), but the database
  // already refuses their posts, comments, messages and likes, and the token cannot be refreshed.
  return json({ ok: true });
});
