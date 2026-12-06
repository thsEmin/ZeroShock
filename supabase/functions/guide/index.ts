// ZeroShock RAG guide — Supabase Edge Function (Deno).
// Retrieves country knowledge from `kb_chunks`, then asks Claude. When that knowledge does not
// answer the question, Claude may search the web and says clearly that the answer comes from the
// internet, not from ZeroShock's own guide. The Anthropic key lives only here
// (set with `supabase secrets set ANTHROPIC_API_KEY=...`).
// Request body: { messages, context, stream? }. With stream=true the answer is sent as
// Server-Sent Events: {type:"delta",text} … then {type:"done",text,sources}; {type:"status",stage:"searching"}
// arrives when a web search starts.
// Open to guests, so every request is validated and rate-limited before Claude is called.
import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';
import { cors, fail } from '../_shared/http.ts';
import { db, envNumber, takeSlot, whoIsAsking, type Limits } from '../_shared/db.ts';
import { MAX_BODY_BYTES, parseRequest, type Context } from './validate.ts';

type Chunk = { title: string; text: string; source_url: string | null };

const LANG_NAME = { az: 'Azerbaijani', en: 'English', ru: 'Russian' } as const;
const REFUSAL_TEXT = { az: 'Bağışlayın, bu suala cavab verə bilmirəm.', en: 'Sorry, I can’t help with that question.', ru: 'Извините, с этим вопросом я помочь не могу.' };
// How a web-based answer starts, so the traveler knows it is not from our checked guide.
const WEB_LEAD = {
  az: 'Bələdçimizdə bu barədə kifayət qədər məlumat yoxdur, amma internetdə tapdıqlarım bunlardır:',
  en: 'Our guide doesn’t have enough information on this, but here’s what I found online:',
  ru: 'В нашем гиде недостаточно информации об этом, но вот что нашлось в интернете:',
};
// What to say when neither the guide nor the web has a usable answer.
const NOTHING_FOUND = {
  az: 'Bu barədə nə bələdçimizdə, nə də internetdə etibarlı məlumat tapa bildim.',
  en: 'I couldn’t find reliable information on this in our guide or online.',
  ru: 'Надёжной информации об этом нет ни в нашем гиде, ни в интернете.',
};

const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY

// [per minute, per day] for one person, then per day for all guests and for everyone together.
// The last two cap the Claude bill: `supabase secrets set GUIDE_DAILY_LIMIT=... GUIDE_GUEST_DAILY_LIMIT=...`.
const LIMITS = {
  user: [10, 200], guest: [5, 40],
  guestsPerDay: envNumber('GUIDE_GUEST_DAILY_LIMIT', 1000), totalPerDay: envNumber('GUIDE_DAILY_LIMIT', 2000),
} satisfies Limits;

// Web searches per answer (each search is billed): `supabase secrets set GUIDE_WEB_SEARCHES=3`.
// `supabase secrets set GUIDE_WEB_SEARCH=off` turns the web fallback off.
const WEB_SEARCHES = Deno.env.get('GUIDE_WEB_SEARCH') === 'off' ? 0 : envNumber('GUIDE_WEB_SEARCHES', 2);
const MAX_CONTINUATIONS = 2; // a long server-side search turn can pause; resume it at most this often
const MAX_SOURCES = 6;

async function retrieve(context: Context, question: string): Promise<Chunk[]> {
  const { data, error } = await db.rpc('search_kb', {
    p_dest: context.dest_iso2, p_home: context.home_iso2, p_lang: context.lang, p_question: question, p_limit: 6,
  });
  if (error) throw new Error(`knowledge search failed: ${error.message}`);
  return data ?? [];
}

const REGION_NAMES = new Intl.DisplayNames(['en'], { type: 'region' });
const countryName = (iso2: string) => { try { return `${REGION_NAMES.of(iso2) ?? iso2} (${iso2})`; } catch { return iso2; } };

function systemPrompt(context: Context, chunks: Chunk[], web: boolean) {
  const lang = context.lang;
  const knowledge = chunks
    .map((c, i) => `[${i + 1}] ${c.title}\n${c.text}${c.source_url ? `\n(Official page: ${c.source_url})` : ''}`)
    .join('\n\n');

  // Full country names: a bare "AZ" reads as Arizona.
  const intro =
    `You are ZeroShock's travel and cultural guide. The traveler is from ${countryName(context.home_iso2)}, ` +
    `going to ${context.city}, ${countryName(context.dest_iso2)}, traveler type: ${context.traveler_type}` +
    (context.diets?.length ? `, dietary needs: ${context.diets.join(', ')}` : '') + '.\n' +
    'Use these details only when they change the answer; do not mention them otherwise, and do not assume the traveler has already arrived.\n' +
    `Answer in ${LANG_NAME[lang] ?? 'English'}, as plain text without tables or headings. ` +
    'When comparing with home (plugs, voltage, prices, customs), compare with the traveler\'s home country. ' +
    (lang === 'az'
      ? 'Write natural, everyday Azerbaijani as spoken in Azerbaijan: no word-for-word translation from English, no Turkish vocabulary. ' +
        'Keep terms people use in English (AI, SIM, eSIM, check-in, Wi-Fi, brand names) in English. '
      : '') + '\n\n';

  // Tone of the popular assistants (ChatGPT, Claude, Gemini): answer what was asked, match its size, sound like a person.
  const style =
    'How to talk:\n' +
    '- Talk like a friendly local friend in a chat app, not like a guidebook. Short, warm, natural.\n' +
    '- Answer what was asked first. Then, only when the moment is right, add ONE short tip or suggestion, like a friend who knows the place would:\n' +
    '  • right moment: it is closely tied to what they asked and they would likely want it now (asked about the metro → the transit card ' +
    'that saves money; asked where to eat → a must-try dish or a dietary catch for them; asked about tipping → the local amount); ' +
    'or it prevents a real problem (a scam, a fine, an offence, a safety risk) linked to their question.\n' +
    '  • wrong moment: greetings, thanks and small talk; a tip on a different topic; something obvious; or a tip already given earlier in this chat.\n' +
    '  • Keep it to one sentence, said naturally ("By the way, …", "Tip: …"), never a list of extra advice. Most answers need no tip at all.\n' +
    '- When the traveler asks for advice or ideas ("what should I…", "any tips…"), give a few good, specific suggestions.\n' +
    '- Match the size of the message. A greeting, thanks or small talk gets one short line back, with no travel facts ' +
    '(for "salam" → just greet back and ask how you can help with the trip). A simple question gets 1–2 sentences, plus a one-line tip if one fits.' +
    'Only a question that really needs steps or several points gets more, and even then keep it under ~5 sentences; ' +
    'use a short list only when there are several separate items.\n' +
    '- Put the answer in the first sentence. No intro like "Great question" or "Welcome to …", and no closing like ' +
    '"Let me know if you need anything else".\n' +
    '- Never repeat the same point twice in one answer.\n' +
    '- If the question is unclear, ask one short clarifying question instead of guessing.\n\n';

  const guideRules =
    'How to answer:\n' +
    '1. First look in the Knowledge below. It is ZeroShock\'s own checked guide for this country, a reference for you, not a script to recite. ' +
    'The search that picked these entries is simple, so some may be unrelated to the question (a greeting can pull in greeting customs): ' +
    'ignore those, and use only the part of an entry that answers the question. When an entry answers the question, base your ' +
    'answer on it and cite it with [n]. If an entry links an official page, you may point the traveler to it.\n';

  const fallback = web
    ? '2. If the Knowledge does not answer the question, or answers only part of it, use web search for the missing part. ' +
      'Prefer official and reliable sources: government and embassy sites, transport operators, mobile operators, tourism boards. ' +
      `Start that part of the answer with exactly this sentence: "${WEB_LEAD[lang] ?? WEB_LEAD.en}" ` +
      'Do not use [n] for facts from the web. If the answer is a price, rule or opening hours, add a few words that it can change.\n' +
      `3. If web search finds nothing reliable either, say: "${NOTHING_FOUND[lang] ?? NOTHING_FOUND.en}" and suggest an official source to check.\n` +
      '4. Do not search the web for small talk or for questions the Knowledge already answers. Search in English or the local language if that gives better results, but answer in the traveler\'s language.\n'
    : '2. If the Knowledge does not cover the question, say so briefly and suggest an official source.\n';

  const always =
    'Never invent facts, prices or phone numbers. For medical or legal questions, point to official services and, in an emergency, to the local emergency number.\n\n';

  return intro + style + guideRules + fallback + always + `Knowledge:\n${knowledge || '(no entries yet for this country)'}`;
}

/** The final answer text. Web-search answers come split into several text blocks around citations, so join without separators. */
const answerText = (content: Anthropic.ContentBlock[]) =>
  content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('').trim();

const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };

/** Guide entries the answer cites with [n], then the web pages it cites (or, failing that, the ones it found). */
function sourcesOf(answer: string, content: Anthropic.ContentBlock[], chunks: Chunk[]): string[] {
  const cited = new Set([...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]) - 1));
  const out = chunks.filter((_, i) => cited.has(i)).map((c) => c.title);

  const pages = new Map<string, string>(); // url -> label
  const add = (url: string | undefined, title: string | null | undefined) => {
    if (url && !pages.has(url)) pages.set(url, title ? `${title} — ${hostOf(url)}` : hostOf(url));
  };
  for (const b of content) {
    if (b.type !== 'text' || !b.citations) continue;
    for (const c of b.citations) if (c.type === 'web_search_result_location') add(c.url, c.title);
  }
  if (!pages.size) {
    for (const b of content) {
      if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content.slice(0, 3)) add(r.url, r.title);
    }
  }
  return [...out, ...pages.values()].slice(0, MAX_SOURCES);
}

function errorBody(err: unknown) {
  if (err instanceof Anthropic.RateLimitError) return { status: 429, error: 'rate_limited' };
  if (err instanceof Anthropic.APIError) { console.error('Claude API error', err.status, err.message); return { status: 502, error: 'upstream_error' }; }
  console.error(err);
  return { status: 500, error: 'internal_error' };
}

type Turn = { stop_reason: Anthropic.Message['stop_reason']; content: Anthropic.ContentBlock[] };

/**
 * Runs the answer, resuming a search turn the server paused. Calls `onText` for every piece of
 * answer text as it arrives. `setCurrent` keeps the live stream so a disconnect can abort it.
 */
async function answer(
  context: Context, chunks: Chunk[], messages: Anthropic.MessageParam[],
  onText?: (text: string) => void, setCurrent?: (s: { abort(): void }) => void,
  onSearch?: () => void,
): Promise<Turn> {
  const web = WEB_SEARCHES > 0;
  const system = systemPrompt(context, chunks, web);
  const tools: Anthropic.ToolUnion[] = web ? [{ type: 'web_search_20250305', name: 'web_search', max_uses: WEB_SEARCHES }] : [];
  let convo = messages;
  const content: Anthropic.ContentBlock[] = [];
  for (let i = 0; ; i++) {
    const s = anthropic.messages.stream({
      model: 'claude-haiku-5-5',
      max_tokens: 2048,
      output_config: { effort: 'low' },
      system,
      ...(tools.length ? { tools } : {}),
      messages: convo,
    });
    setCurrent?.(s);
    if (onText) s.on('text', onText);
    // A web search takes seconds before any text: tell the app, so the traveler sees why.
    if (onSearch) s.on('streamEvent', (e) => {
      if (e.type === 'content_block_start' && e.content_block.type === 'server_tool_use') onSearch();
    });
    const msg = await s.finalMessage();
    content.push(...msg.content);
    if (msg.stop_reason !== 'pause_turn' || i >= MAX_CONTINUATIONS) return { stop_reason: msg.stop_reason, content };
    // The server resumes on its own when the paused assistant turn is sent back.
    convo = [...convo, { role: 'assistant', content: msg.content }];
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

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
    if (!(await takeSlot('guide', await whoIsAsking(req), LIMITS))) return fail(429, 'rate_limited');
    chunks = await retrieve(context, messages[messages.length - 1].content);
  } catch (err) {
    console.error(err);
    return fail(500, 'internal_error');
  }

  const refusal = REFUSAL_TEXT[context.lang] ?? REFUSAL_TEXT.en;

  if (!stream) {
    try {
      const turn = await answer(context, chunks, messages);
      if (turn.stop_reason === 'refusal') return Response.json({ answer: refusal, sources: [] }, { headers: cors });
      const text = answerText(turn.content);
      return Response.json({ answer: text, sources: sourcesOf(text, turn.content, chunks) }, { headers: cors });
    } catch (err) {
      const e = errorBody(err);
      return Response.json({ error: e.error }, { status: e.status, headers: cors });
    }
  }

  const enc = new TextEncoder();
  let current: { abort(): void } | undefined;
  let cancelled = false;
  const sse = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => {
        try { controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`)); } catch { /* the app disconnected */ }
      };
      try {
        const turn = await answer(context, chunks, messages, (text) => send({ type: 'delta', text }), (s) => {
          current = s;
          if (cancelled) s.abort();
        }, () => send({ type: 'status', stage: 'searching' }));
        if (turn.stop_reason === 'refusal') {
          send({ type: 'done', text: refusal, sources: [] });
        } else {
          const text = answerText(turn.content);
          send({ type: 'done', text, sources: sourcesOf(text, turn.content, chunks) });
        }
      } catch (err) {
        if (!cancelled) send({ type: 'error', error: errorBody(err).error });
      } finally {
        try { controller.close(); } catch { /* the app disconnected */ }
      }
    },
    cancel() { cancelled = true; current?.abort(); }, // the app disconnected: stop paying for the answer
  });
  return new Response(sse, { headers: { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
});
