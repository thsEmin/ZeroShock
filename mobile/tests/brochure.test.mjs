// Brochure data builder: every supported pair × language, i18n parity, sparse-data fallbacks, share text.
// Run: npm test   (node --test with tests/support/register.mjs, no extra dependencies)
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { buildBrochureData, formatBrochureShareText, staticBrochures } = await import('../src/lib/brochure.ts');
const { brochureDictionaries, bt } = await import('../src/i18n/brochure.ts');
const { countries } = await import('../src/data/countries.ts');
const { default: comparisons } = await import('../src/data/comparisons.json');

const LANGS = ['az', 'en', 'ru'];
const codes = countries.map((c) => c.code);
const pairs = codes.flatMap((h) => codes.filter((d) => d !== h).map((d) => [h, d]));
const comparisonPairs = Object.keys(comparisons).map((k) => k.split('_'));
const placeholder = /\{\w+\}|undefined|NaN|\[object/;

test('there are 30 countries and every Azerbaijan pair has a comparison', () => {
  assert.equal(codes.length, 30);
  assert.equal(comparisonPairs.length, 58);
  for (const c of codes.filter((x) => x !== 'AZ')) {
    assert.ok(comparisons[`AZ_${c}`], `AZ_${c}`);
    assert.ok(comparisons[`${c}_AZ`], `${c}_AZ`);
  }
});

test('brochure dictionaries have identical, non-empty keys in az/en/ru', () => {
  const keys = Object.keys(brochureDictionaries.az).sort();
  for (const lang of LANGS) {
    assert.deepEqual(Object.keys(brochureDictionaries[lang]).sort(), keys, lang);
    for (const k of keys) assert.ok(brochureDictionaries[lang][k].trim(), `${lang}.${k} empty`);
  }
  assert.equal(bt('az', 'launch'), 'Broşür kimi bax');
  assert.equal(bt('en', 'launch'), 'View as Brochure');
  assert.equal(bt('ru', 'launch'), 'Открыть как брошюру');
  assert.equal(bt('en', 'tagline', { city: 'Tokyo' }), 'Tokyo, without the culture shock');
});

test(`builds for all ${pairs.length} pairs × 3 languages without throwing or leaking placeholders`, () => {
  for (const [h, d] of pairs) {
    for (const lang of LANGS) {
      const b = buildBrochureData(h, d, lang);
      const where = `${h}→${d} ${lang}`;
      assert.equal(b.home.code, h, where);
      assert.equal(b.dest.code, d, where);
      assert.ok(b.title && b.city && b.tagline && b.route, where);
      assert.equal(b.fileName, `zeroshock-${h.toLowerCase()}-to-${d.toLowerCase()}-brochure.png`);
      assert.ok(b.facts.some((f) => f.key === 'currency' && f.value === b.dest.currency), where);
      assert.ok(b.localSpots.length >= 1 && b.localSpots.length <= 4, `${where} local spots ${b.localSpots.length}`);
      assert.ok(b.familiarSpots.length <= 2, where);
      const text = JSON.stringify({ ...b, hero: null, staticImage: null });
      assert.doesNotMatch(text, placeholder, `${where} has a placeholder`);
      for (const s of [...b.localSpots, ...b.familiarSpots]) assert.ok(s.name.trim() && s.kind.trim(), where);
    }
  }
});

test('every comparison pair gets real culture content in every language', () => {
  for (const [h, d] of comparisonPairs) {
    for (const lang of LANGS) {
      const b = buildBrochureData(h, d, lang);
      const where = `${h}→${d} ${lang}`;
      assert.equal(b.hasCulture, true, where);
      assert.equal(b.shocks.length, 3, where);
      assert.ok(b.dos.length >= 1 && b.donts.length >= 1, where);
      assert.ok(b.phrases.length >= 1, where);
      assert.ok(b.greeting && b.tipping, where);
      assert.ok(b.distance >= 0 && b.distance <= 100 && b.distanceLabel, where);
      assert.ok(b.shocks.every((s) => s.title && s.detail), where);
    }
  }
});

test('culture notes come from the active language', () => {
  const az = buildBrochureData('AZ', 'JP', 'az');
  const en = buildBrochureData('AZ', 'JP', 'en');
  const ru = buildBrochureData('AZ', 'JP', 'ru');
  const cmp = comparisons.AZ_JP;
  const titles = (l) => [...cmp.shocks].map((s) => s.title[l]);
  assert.ok(titles('az').includes(az.shocks[0].title));
  assert.ok(titles('en').includes(en.shocks[0].title));
  assert.ok(titles('ru').includes(ru.shocks[0].title));
  assert.match(ru.shocks.map((s) => s.title).join(' '), /[а-яё]/i);
  assert.equal(en.title, 'Japan');
  assert.equal(ru.title, 'Япония');
  assert.equal(az.title, 'Yaponiya');
});

test('shocks are ordered most severe first', () => {
  const rank = { high: 0, medium: 1, low: 2 };
  for (const [h, d] of comparisonPairs) {
    const s = buildBrochureData(h, d, 'en').shocks.map((x) => rank[x.severity ?? 'low']);
    assert.deepEqual(s, [...s].sort((a, b) => a - b), `${h}→${d}`);
  }
});

test('Azerbaijan → Japan uses real Tokyo data', () => {
  const b = buildBrochureData('AZ', 'JP', 'en');
  assert.equal(b.city, 'Tokyo');
  assert.equal(b.facts.find((f) => f.key === 'emergency').value, '110');
  assert.match(b.facts.find((f) => f.key === 'currency').note, /^1 AZN ≈ [\d ,]+ JPY$/);
  assert.equal(b.hero?.kind, 'landmark');
  assert.match(b.hero.photo.uri, /^https:\/\/thumb\.wikimedia\.org\//, 'CORS-enabled thumbnail, not the redirecting Commons link');
  for (const c of countries) {
    const uri = buildBrochureData('AZ', c.code, 'en').hero?.photo?.uri;
    if (uri) assert.doesNotMatch(uri, /commons\.wikimedia\.org/, `${c.code} cover must not use the redirect link`);
  }
  assert.equal(countries.filter((c) => buildBrochureData('AZ', c.code, 'en').hero).length, 29);
  assert.ok(b.familiarSpots.some((s) => s.name === 'Bosphorus Hasan' && s.area === 'Shinjuku'));
  assert.ok(b.localSpots.every((s) => s.area), 'real Tokyo places come with a neighbourhood');
});

test('sparse pairs fall back cleanly: no comparison, no landmark photo, no familiar restaurants, same currency', () => {
  // France → Japan has no bundled comparison; Samoa has no landmark photo or Azerbaijani restaurant.
  const noCmp = buildBrochureData('FR', 'JP', 'en');
  assert.equal(noCmp.hasCulture, false);
  assert.deepEqual([noCmp.shocks, noCmp.dos, noCmp.donts, noCmp.phrases], [[], [], [], []]);
  assert.equal(noCmp.distance, null);
  assert.equal(noCmp.distanceLabel, null);
  assert.equal(noCmp.greeting, null);
  assert.ok(noCmp.localSpots.length >= 1);

  const samoa = buildBrochureData('AZ', 'WS', 'ru');
  assert.equal(samoa.hero, null, 'no landmark and a dead festival photo → typographic cover');
  assert.equal(buildBrochureData('AZ', 'FJ', 'en').hero?.kind, 'event', 'no landmark → festival photo');
  assert.equal(samoa.familiarSpots.length, 0);
  assert.equal(samoa.localSpots.length, 4, 'an empty familiar section gives its room to local picks');

  const sameCurrency = buildBrochureData('FR', 'ES', 'en');
  assert.equal(sameCurrency.facts.find((f) => f.key === 'currency').note, undefined);

  const unknown = buildBrochureData('XX', 'JP', 'en');
  assert.ok(unknown.title);
});

test('share text is a readable summary of the same brochure', () => {
  const b = buildBrochureData('AZ', 'JP', 'en');
  const text = formatBrochureShareText(b, 'https://example.test/culture');
  const lines = text.split('\n');
  assert.equal(lines[0], 'ZeroShock · Travel brochure');
  assert.equal(lines[1], 'Azerbaijan → Japan · Tokyo');
  assert.ok(lines.includes('Culture shocks to expect:'));
  assert.ok(lines.includes(`• ${b.shocks[0].title}`));
  assert.ok(lines.includes('Where to eat:'));
  assert.ok(lines.some((l) => l.startsWith('• Bosphorus Hasan (Shinjuku)')));
  assert.ok(lines.includes('Currency: JPY · Emergency: 110'));
  assert.equal(lines.at(-1), 'Full guide: https://example.test/culture');
  assert.doesNotMatch(text, placeholder);

  const ru = formatBrochureShareText(buildBrochureData('AZ', 'TR', 'ru'));
  assert.ok(ru.startsWith('ZeroShock · Туристическая брошюра\nАзербайджан → Турция'));
  assert.ok(!ru.includes('Полный путеводитель'), 'no link line without a URL');

  const sparse = formatBrochureShareText(buildBrochureData('FR', 'JP', 'az'));
  assert.ok(!sparse.includes('Gözlənilən mədəniyyət şokları'), 'no empty shocks section');
  assert.ok(sparse.includes('Harada yemək:'));
});

test('static poster hook is empty by default and off for every pair', () => {
  assert.deepEqual(Object.keys(staticBrochures), []);
  assert.equal(buildBrochureData('AZ', 'JP', 'en').staticImage, null);
});
