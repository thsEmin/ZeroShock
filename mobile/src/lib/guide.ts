import { fetch as expoFetch } from 'expo/fetch';
import { supabase } from './supabase';
import { getCatalogCity } from './catalog';
import { demoAnswers } from '../data/tokyo';
import { findComparison } from '../data/comparisons';
import { dictionaries } from '../i18n/strings';
import type { Language } from '../i18n/strings';
import type { TravelerType } from '../state/useAppStore';
import type { Diet } from '../data/tokyo';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };
export type GuideAnswer = { text: string; sources: string[]; demo?: boolean };

export type GuideContext = {
  lang: Language;
  home_iso2: string;
  dest_iso2: string;
  city: string;
  traveler_type: TravelerType;
  diets: Diet[];
};

/** Too many questions in a short time. */
export class GuideBusyError extends Error {}

const FUNCTION_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ? `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/guide` : null;

/** Demo answers for cities other than Tokyo, built from the bundled city and comparison data. */
function demoFor(context: GuideContext, question: string): { answer: Record<Language, string>; sources: string[] } {
  const city = getCatalogCity(context.dest_iso2);
  const fill = (key: 'demoOther' | 'demoEmergency') =>
    Object.fromEntries((['az', 'en', 'ru'] as const).map((l) => [l, dictionaries[l][key].replace('{city}', city.name[l]).replace('{n}', city.emergency)])) as Record<Language, string>;
  const tipping = findComparison(context.home_iso2, context.dest_iso2)?.tips.tipping;
  if (tipping && /bəxşiş|tip|чаев/i.test(question)) return { answer: tipping, sources: ['Cultural comparison'] };
  if (/təcili|emergency|экстрен|polis|police|полиц/i.test(question)) return { answer: fill('demoEmergency'), sources: [] };
  return { answer: fill('demoOther'), sources: [] };
}

/**
 * Asks the RAG guide and streams the answer through `onDelta` as it is written.
 * With Supabase configured this calls the `guide` Edge Function (Claude runs server-side;
 * the API key never ships in the app). Without it, a matching demo answer is "typed out".
 */
export async function askGuide(
  history: ChatTurn[], context: GuideContext, onDelta: (textSoFar: string) => void, onSearching?: () => void,
): Promise<GuideAnswer> {
  if (supabase && FUNCTION_URL) {
    const { data } = await supabase.auth.getSession();
    const res = await expoFetch(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
        ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
      },
      body: JSON.stringify({ messages: history, context, stream: true }),
    });
    if (res.status === 429) throw new GuideBusyError();
    if (!res.ok || !res.body) throw new Error(`guide ${res.status}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let text = '';
    let sources: string[] = [];
    let finished = false;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buffer.indexOf('\n\n')) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 2);
        if (!line.startsWith('data:')) continue;
        const evt = JSON.parse(line.slice(5));
        if (evt.type === 'delta') { text += evt.text; onDelta(text); }
        else if (evt.type === 'status' && evt.stage === 'searching') onSearching?.();
        else if (evt.type === 'done') { sources = evt.sources ?? []; if (evt.text) text = evt.text; finished = true; }
        else if (evt.type === 'error') throw evt.error === 'rate_limited' ? new GuideBusyError() : new Error(evt.error);
      }
    }
    if (!finished || !text) throw new Error('guide answer was cut off');
    return { text, sources };
  }

  // Demo mode: hand over the matching sample answer; the chat types it out.
  const question = history[history.length - 1]?.content ?? '';
  const hit = context.dest_iso2 === 'JP' ? demoAnswers.find((d) => d.match.test(question)) ?? demoAnswers[0] : demoFor(context, question);
  const full = hit.answer[context.lang];
  await new Promise((r) => setTimeout(r, 400));
  onDelta(full);
  return { text: full, sources: hit.sources, demo: true };
}
