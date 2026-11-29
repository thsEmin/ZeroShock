// Shared by the functions: CORS, JSON answers, a bounded body reader and secret comparison.
export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, accept',
};

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { ...cors, ...headers } });
export const fail = (status: number, error: string) => json({ error }, status);

/** The parsed JSON body, or null when it is too long or not JSON. */
export async function readJson(req: Request, maxBytes: number): Promise<unknown> {
  if (Number(req.headers.get('content-length')) > maxBytes) return null;
  try {
    const raw = await req.text();
    return raw.length > maxBytes ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Compares secrets without leaking, through timing, how much of a guess was right. */
export async function sameSecret(a: string | null | undefined, b: string | null | undefined): Promise<boolean> {
  if (!a || !b) return false;
  const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]), 0) === 0;
}
