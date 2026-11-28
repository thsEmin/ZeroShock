// ZeroShock RAG guide — Supabase Edge Function (Deno).
// Retrieves country knowledge from `kb_chunks`, then asks Claude. The Anthropic key
// lives only here (set with `supabase secrets set ANTHROPIC_API_KEY=...`).
// Request body: { messages, context, stream? }. With stream=true the answer is sent as
// Server-Sent Events: {type:"delta",text} … then {type:"done",text,sources}.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, accept',
};

type Turn = { role: 'user' | 'assistant'; content: string };
type Context = { lang: 'az' | 'en' | 'ru'; home_iso2: string; dest_iso2: string; city: string; traveler_type: string; diets: string[] };
type Chunk = { title: string; text: string; source_url: string | null };

const LANG_NAME = { az: 'Azerbaijani', en: 'English', ru: 'Russian' } as const;
const REFUSAL_TEXT = { az: 'Bağışlayın, bu suala kömək edə bilmirəm.', en: 'Sorry, I can’t help with that question.', ru: 'Извините, с этим вопросом я помочь не могу.' };

const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

async function retrieve(destIso2: string, question: string): Promise<Chunk[]> {
  const words = question.toLowerCase().match(/[\p{L}\d]{3,}/gu)?.slice(0, 8).join(' | ') ?? '';
  let { data } = await db
    .from('kb_chunks')
    .select('title, text, source_url')
    .eq('country_iso2', destIso2)
    .textSearch('fts', words, { type: 'websearch', config: 'simple' })
    .limit(6);
  if (!data?.length) {
    ({ data } = await db.from('kb_chunks').select('title, text, source_url').eq('country_iso2', destIso2).limit(6));
  }
  return data ?? [];
}

function systemPrompt(context: Context, chunks: Chunk[]) {
  const knowledge = chunks.map((c, i) => `[${i + 1}] ${c.title}\n${c.text}`).join('\n\n');
  return (
    `You are ZeroShock's travel and cultural guide. The traveler is from ${context.home_iso2}, ` +
    `going to ${context.city} (${context.dest_iso2}), traveler type: ${context.traveler_type}` +
    (context.diets?.length ? `, dietary needs: ${context.diets.join(', ')}` : '') + '.\n' +
    `Answer in ${LANG_NAME[context.lang] ?? 'English'}, in 2–5 short sentences, practical and friendly. ` +
    'Base your answer on the knowledge below and cite it with [n]. If the knowledge does not cover the ' +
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

  let body: { messages: Turn[]; context: Context; stream?: boolean };
  try { body = await req.json(); } catch { return Response.json({ error: 'bad_json' }, { status: 400, headers: cors }); }
  const { messages, context } = body;
  if (!messages?.length || !context) return Response.json({ error: 'messages and context required' }, { status: 400, headers: cors });

  const question = messages[messages.length - 1].content.slice(0, 2000);
  const chunks = await retrieve(context.dest_iso2, question);

  const claudeStream = anthropic.beta.messages.stream({
    model: 'claude-opus-5-5',
    max_tokens: 8000,
    output_config: { effort: 'low' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: systemPrompt(context, chunks),
    messages: messages.slice(-12),
  });

  if (!body.stream) {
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
      const send = (obj: unknown) => controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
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
        controller.close();
      }
    },
  });
  return new Response(sse, { headers: { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
});
