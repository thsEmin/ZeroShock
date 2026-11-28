// Merges `../country pairs/*.json` into `src/data/comparisons.json`, which the app bundles.
// Run `npm run data` after adding or editing a batch file.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const sourceDir = fileURLToPath(new URL('../../country pairs/', import.meta.url));
const outFile = fileURLToPath(new URL('../src/data/comparisons.json', import.meta.url));

const errors = [];
const check = (ok, message) => { if (!ok) errors.push(message); };
const text = (value, at) => {
  for (const lang of ['az', 'en', 'ru']) check(typeof value?.[lang] === 'string' && value[lang].trim(), `${at}: missing "${lang}" text`);
};
const list = (value, at, each) => {
  check(Array.isArray(value) && value.length > 0, `${at}: expected a non-empty list`);
  if (Array.isArray(value)) value.forEach((item, i) => each(item, `${at}[${i}]`));
};
const entry = (item, at) => { text(item?.title, `${at}.title`); text(item?.detail, `${at}.detail`); };
const rated = (item, at) => {
  check(['high', 'medium', 'low'].includes(item?.severity), `${at}: bad severity "${item?.severity}"`);
  entry(item, at);
};

const pairs = {};
for (const file of readdirSync(sourceDir).filter((f) => f.endsWith('.json')).sort()) {
  let batch;
  try {
    batch = JSON.parse(readFileSync(sourceDir + file, 'utf8'));
  } catch (err) {
    errors.push(`${file}: ${err.message}`);
    continue;
  }
  list(batch, file, (p, at) => {
    const key = `${p?.home}_${p?.dest}`;
    const where = `${at} ${key}`;
    check(/^[A-Z]{2}_[A-Z]{2}$/.test(key) && p.home !== p.dest, `${where}: bad country codes`);
    check(!pairs[key], `${where}: duplicate pair`);
    check(Number.isFinite(p?.distance) && p.distance >= 0 && p.distance <= 100, `${where}: distance must be 0–100`);
    list(p?.groups, `${where}.groups`, (g, gAt) => {
      check(['taboos', 'etiquette', 'rules'].includes(g?.key), `${gAt}: unknown group "${g?.key}"`);
      list(g?.items, `${gAt}.items`, rated);
    });
    list(p?.shocks, `${where}.shocks`, rated);
    list(p?.similarities, `${where}.similarities`, entry);
    text(p?.tips?.greeting, `${where}.tips.greeting`);
    text(p?.tips?.tipping, `${where}.tips.tipping`);
    list(p?.tips?.phrases, `${where}.tips.phrases`, (f, fAt) => {
      check(f?.local && f?.pronunciation, `${fAt}: missing phrase or pronunciation`);
      text(f?.meaning, `${fAt}.meaning`);
    });
    pairs[key] = p;
  });
}

if (errors.length) {
  console.error(`${errors.length} problem(s), nothing written:\n${errors.join('\n')}`);
  process.exit(1);
}
writeFileSync(outFile, JSON.stringify(pairs) + '\n');
console.log(`Wrote ${Object.keys(pairs).length} country pairs to src/data/comparisons.json`);
