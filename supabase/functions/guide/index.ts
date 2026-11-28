// ZeroShock RAG guide — Supabase Edge Function (Deno).
// Retrieves country knowledge from `kb_chunks`, then asks Claude. The Anthropic key
// lives only here (set with `supabase secrets set ANTHROPIC_API_KEY=...`).
// Request body: { messages, context, stream? }. With stream=true the answer is sent as
// Server-Sent Events: {type:"delta",text} … then {type:"done",text,sources}.
// Open to guests, so every request is validated and rate-limited before Claude is called.
import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { MAX_BODY_BYTES, parseRequest, type Context } from './validate.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, accept',
};

type Chunk = { title: string; text: string; source_url: string | null };

const LANG_NAME = { az: 'Azerbaijani', en: 'English', ru: 'Russian' } as const;
const REFUSAL_TEXT = { az: 'Bağışlayın, bu suala cavab verə bilmirəm.', en: 'Sorry, I can’t help with that question.', ru: 'Извините, с этим вопросом я помочь не могу.' };

const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

// Requests per minute / per day for one person, and per day for everyone together.
// The last one caps the Claude bill; change it with `supabase secrets set GUIDE_DAILY_LIMIT=...`.
const LIMITS = { user: [10, 200], guest: [5, 40] } as const;
const DAILY_LIMIT = Number(Deno.env.get('GUIDE_DAILY_LIMIT')) || 2000;

/** The signed-in user's id, or a hash of the caller's IP address for guests. */
async function whoIsAsking(req: Request): Promise<{ id: string; kind: keyof typeof LIMITS }> {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (token && token.split('.').length === 3) { // publishable keys are not JWTs
    const { data } = await db.auth.getUser(token);
    if (data.user) return { id: `u:${data.user.id}`, kind: 'user' };
  }
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const salted = new TextEncoder().encode(`${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}:${ip}`);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', salted));
  return { id: 'g:' + Array.from(digest.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join(''), kind: 'guest' };
}

async function retrieve(context: Context, question: string): Promise<Chunk[]> {
  const { data, error } = await db.rpc('search_kb', {
    p_dest: context.dest_iso2, p_home: context.home_iso2, p_lang: context.lang, p_question: question, p_limit: 6,
  });
  if (error) throw new Error(`knowledge search failed: ${error.message}`);
  return data ?? [];
}

function systemPrompt(context: Context, chunks: Chunk[]) {
  const knowledge = chunks.map((c, i) => `[${i + 1}] ${c.title}\n${c.text}`).join('\n\n');
  return (
    `You are ZeroShock's travel and cultural guide. The traveler is from ${context.home_iso2}, ` +
    `going to ${context.city} (${context.dest_iso2}), traveler type: ${context.traveler_type}` +
    (context.diets?.length ? `, dietary needs: ${context.diets.join(', ')}` : '') + '.\n' +
    `Answer in ${LANG_NAME[context.lang] ?? 'English'}, in 2–5 short sentences, practical and friendly. ` +
    (context.lang === 'az'
      ? 'Write natural, everyday Azerbaijani as spoken in Azerbaijan: no word-for-word translation from English, no Turkish vocabulary. ' +
        'Keep terms people use in English (AI, SIM, eSIM, check-in, Wi-Fi, brand names) in English. '
      : '') +
    'Base your answer on the knowledge below and cite it with [n]. Entries unrelated to the question can be ignored. If the knowledge does not cover the ' +
    'question, say so briefly and suggest an official source — do not invent facts, prices or numbers. ' +
    'For medical or legal questions, point to official services.\n\n' +
    `Knowledge:\n${knowledge || '(no entries yet for this country)'}`
  );
}

const citedSources = (answer: string, chunks: Chunk[]) => {
  const cited = new Set([...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]) - 1));
  return chunks.filter((_, i) => cited.has(i)).map((c) => c.title);
};

function errorBody(err: unknown) {
  if (err instanceof Anthropic.RateLimitError) return { status: 429, error: 'rate_limited' };
  if (err instanceof Anthropic.APIError) { console.error('Claude API error', err.status, err.message); return { status: 502, error: 'upstream_error' }; }
  console.error(err);
  return { status: 500, error: 'internal_error' };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const fail = (status: number, error: string) => Response.json({ error }, { status, headers: cors });
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');

  if (Number(req.headers.get('content-length')) > MAX_BODY_BYTES) return fail(413, 'too_long');
  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return fail(413, 'too_long');
    body = JSON.parse(raw);
  } catch { return fail(400, 'bad_json'); }
  const parsed = parseRequest(body);
  if (!parsed.ok) return fail(400, parsed.error);
  const { messages, context, stream } = parsed.value;

  let chunks: Chunk[];
  try {
    const who = await whoIsAsking(req);
    const [perMinute, perDay] = LIMITS[who.kind];
    const { data: limited, error } = await db.rpc('take_guide_slot', {
      p_who: who.id, p_per_minute: perMinute, p_per_day: perDay, p_global_per_day: DAILY_LIMIT,
    });
    if (error) throw new Error(`rate limit check failed: ${error.message}`);
    if (limited) {
      if (limited === 'global') console.error('guide: daily limit for all users reached');
      return fail(429, 'rate_limited');
    }
    chunks = await retrieve(context, messages[messages.length - 1].content);
  } catch (err) {
    console.error(err);
    return fail(500, 'internal_error');
  }

  const claudeStream = anthropic.messages.stream({
    model: 'claude-haiku-5-5',
    max_tokens: 8000,
    output_config: { effort: 'low' },
    system: systemPrompt(context, chunks),
    messages,
  });

  if (!stream) {
    try {
      const response = await claudeStream.finalMessage();
      if (response.stop_reason === 'refusal') return Response.json({ answer: REFUSAL_TEXT[context.lang] ?? REFUSAL_TEXT.en, sources: [] }, { headers: cors });
      const answer = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim();
      return Response.json({ answer, sources: citedSources(answer, chunks) }, { headers: cors });
    } catch (err) {
      const e = errorBody(err);
      return Response.json({ error: e.error }, { status: e.status, headers: cors });
    }
  }

  const enc = new TextEncoder();
  const sse = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => {
        try { controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`)); } catch { /* the app disconnected */ }
      };
      claudeStream.on('text', (text) => send({ type: 'delta', text }));
      try {
        const response = await claudeStream.finalMessage();
        if (response.stop_reason === 'refusal') {
          send({ type: 'done', text: REFUSAL_TEXT[context.lang] ?? REFUSAL_TEXT.en, sources: [] });
        } else {
          const answer = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim();
          send({ type: 'done', text: answer, sources: citedSources(answer, chunks) });
        }
      } catch (err) {
        send({ type: 'error', error: errorBody(err).error });
      } finally {
        try { controller.close(); } catch { /* the app disconnected */ }
      }
    },
    cancel() { claudeStream.abort(); }, // the app disconnected: stop paying for the answer
  });
  return new Response(sse, { headers: { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
});
