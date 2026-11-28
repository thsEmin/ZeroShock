import { fetch as expoFetch } from 'expo/fetch';
import { supabase } from './supabase';
import { demoAnswers } from '../data/tokyo';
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

const FUNCTION_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ? `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/guide` : null;

/**
 * Asks the RAG guide and streams the answer through `onDelta` as it is written.
 * With Supabase configured this calls the `guide` Edge Function (Claude runs server-side;
 * the API key never ships in the app). Without it, a matching demo answer is "typed out".
 */
export async function askGuide(history: ChatTurn[], context: GuideContext, onDelta: (textSoFar: string) => void): Promise<GuideAnswer> {
  if (supabase && FUNCTION_URL) {
    const { data } = await supabase.auth.getSession();
    const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;
    const res = await expoFetch(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        apikey: anon,
        Authorization: `Bearer ${data.session?.access_token ?? anon}`,
      },
      body: JSON.stringify({ messages: history, context, stream: true }),
    });
    if (!res.ok || !res.body) throw new Error(`guide ${res.status}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let text = '';
    let sources: string[] = [];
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
        else if (evt.type === 'done') { sources = evt.sources ?? []; if (evt.text) text = evt.text; }
        else if (evt.type === 'error') throw new Error(evt.error);
      }
    }
    return { text, sources };
  }

  // Demo mode: reveal a matching sample answer word by word.
  const question = history[history.length - 1]?.content ?? '';
  const hit = demoAnswers.find((d) => d.match.test(question)) ?? demoAnswers[0];
  const full = hit.answer[context.lang];
  const words = full.split(' ');
  for (let i = 1; i <= words.length; i++) {
    await new Promise((r) => setTimeout(r, 35));
    onDelta(words.slice(0, i).join(' '));
  }
  return { text: full, sources: hit.sources, demo: true };
}
