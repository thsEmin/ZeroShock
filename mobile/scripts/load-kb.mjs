// Turns the cultural comparisons and the practical essentials into guide knowledge (`kb_chunks`) and uploads it to Supabase.
// Run `npm run data` first, then `npm run kb` (or `npm run kb -- --dry-run` to only count rows).
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in ../supabase/.env (never commit that file).
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { essentialChunks } from './essentials.mjs';

const LANGS = ['az', 'en', 'ru'];
const TITLES = {
  tipping: { az: 'Bəxşiş', en: 'Tipping (tips)', ru: 'Чаевые' },
  greeting: { az: 'Salamlaşma', en: 'Greeting', ru: 'Приветствие' },
  phrases: { az: 'Faydalı ifadələr', en: 'Useful phrases', ru: 'Полезные фразы' },
};
const GROUP_TOPIC = { taboos: 'taboo', etiquette: 'etiquette', rules: 'rule' };

/** One row per fact, language and country pair. */
export function buildChunks(pairs) {
  const rows = [];
  for (const [key, p] of Object.entries(pairs)) {
    for (const lang of LANGS) {
      const add = (topic, id, title, text) =>
        rows.push({ country_iso2: p.dest, home_iso2: p.home, lang, topic, title, text, source_url: null, source_key: `${key}:${id}:${lang}` });
      for (const g of p.groups) g.items.forEach((x, i) => add(GROUP_TOPIC[g.key], `${g.key}.${i}`, x.title[lang], x.detail[lang]));
      p.shocks.forEach((x, i) => add('shock', `shocks.${i}`, x.title[lang], x.detail[lang]));
      p.similarities.forEach((x, i) => add('similarity', `similarities.${i}`, x.title[lang], x.detail[lang]));
      add('tipping', 'tipping', TITLES.tipping[lang], p.tips.tipping[lang]);
      add('greeting', 'greeting', TITLES.greeting[lang], p.tips.greeting[lang]);
      add('phrases', 'phrases', TITLES.phrases[lang], p.tips.phrases.map((f) => `${f.meaning[lang]}: ${f.local} [${f.pronunciation}]`).join('; '));
    }
  }
  return rows;
}

async function main() {
  const file = fileURLToPath(new URL('../src/data/comparisons.json', import.meta.url));
  const rows = [...buildChunks(JSON.parse(readFileSync(file, 'utf8'))), ...essentialChunks()];
  console.log(`${rows.length} knowledge entries built`);
  if (process.argv.includes('--dry-run')) return;

  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in supabase/.env');
  const { createClient } = await import('@supabase/supabase-js');
  const db = createClient(url, key, { auth: { persistSession: false } });

  const loaded_at = new Date().toISOString();
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from('kb_chunks').upsert(rows.slice(i, i + 500).map((r) => ({ ...r, loaded_at })), { onConflict: 'source_key' });
    if (error) throw new Error(`Upload failed at row ${i}: ${error.message}`);
    console.log(`${Math.min(i + 500, rows.length)} / ${rows.length}`);
  }
  // Remove entries that are no longer in the source. Hand-written rows have no loaded_at.
  const { error } = await db.from('kb_chunks').delete().lt('loaded_at', loaded_at);
  if (error) throw new Error(`Cleanup failed: ${error.message}`);
  console.log('Done');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error(err.message); process.exit(1); });
}
