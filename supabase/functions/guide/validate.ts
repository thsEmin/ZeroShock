// Checks everything the app sends before any of it reaches the database or Claude.
export type Lang = 'az' | 'en' | 'ru';
export type Turn = { role: 'user' | 'assistant'; content: string };
export type Context = { lang: Lang; home_iso2: string; dest_iso2: string; city: string; traveler_type: string; diets: string[] };
export type GuideRequest = { messages: Turn[]; context: Context; stream: boolean };

export const MAX_BODY_BYTES = 128_000;
const MAX_QUESTION = 1000;
const MAX_ANSWER = 2000; // older answers are cut to this, so a client can't send long made-up history
const MAX_TURNS = 12;

const LANGS = ['az', 'en', 'ru'];
const TRAVELERS = ['tourist', 'student', 'expat'];
const ISO2 = /^[A-Z]{2}$/;
const CITY = /^[\p{L}\p{M} .'’()-]{1,60}$/u; // no line breaks or symbols: it goes into the system prompt
const DIET = /^[a-z_]{1,20}$/;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Returns a clean request, or the reason it was rejected. */
export function parseRequest(body: unknown): { ok: true; value: GuideRequest } | { ok: false; error: string } {
  if (!isObject(body) || !Array.isArray(body.messages) || !isObject(body.context)) return { ok: false, error: 'messages and context required' };

  const c = body.context;
  const diets = c.diets ?? [];
  if (
    !LANGS.includes(c.lang as string) || !TRAVELERS.includes(c.traveler_type as string) ||
    typeof c.home_iso2 !== 'string' || !ISO2.test(c.home_iso2) ||
    typeof c.dest_iso2 !== 'string' || !ISO2.test(c.dest_iso2) ||
    typeof c.city !== 'string' || !CITY.test(c.city) ||
    !Array.isArray(diets) || diets.length > 10 || !diets.every((d) => typeof d === 'string' && DIET.test(d))
  ) return { ok: false, error: 'bad_context' };

  let messages: Turn[] = [];
  for (const m of body.messages.slice(-MAX_TURNS)) {
    if (!isObject(m) || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return { ok: false, error: 'bad_message' };
    let content = m.content.trim();
    if (m.role === 'user' && content.length > MAX_QUESTION) return { ok: false, error: 'too_long' };
    if (m.role === 'assistant') content = content.slice(0, MAX_ANSWER);
    if (content) messages.push({ role: m.role, content });
  }
  // Cutting old turns can leave an answer first, but a conversation has to start with the user.
  const firstUser = messages.findIndex((m) => m.role === 'user');
  messages = firstUser < 0 ? [] : messages.slice(firstUser);
  if (messages.at(-1)?.role !== 'user') return { ok: false, error: 'question required' };

  return {
    ok: true,
    value: {
      messages,
      context: {
        lang: c.lang as Lang, home_iso2: c.home_iso2, dest_iso2: c.dest_iso2, city: c.city,
        traveler_type: c.traveler_type as string, diets: diets as string[],
      },
      stream: body.stream === true,
    },
  };
}
