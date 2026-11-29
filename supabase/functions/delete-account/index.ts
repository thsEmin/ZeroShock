// Deletes the signed-in person's account. Every table that holds their data references auth.users
// with `on delete cascade`, so the profile, flights, push tokens and forwarding address go with it.
import { cors, fail, json } from '../_shared/http.ts';
import { db, signedInUser } from '../_shared/db.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');
  const user = await signedInUser(req);
  if (!user) return fail(401, 'not_signed_in');
  const { error } = await db.auth.admin.deleteUser(user);
  if (error) {
    console.error('account deletion failed', error.message);
    return fail(500, 'internal_error');
  }
  return json({ deleted: true });
});
