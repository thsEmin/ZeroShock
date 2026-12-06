// Builds the "View as Brochure" content for one origin → destination pair from the bundled app
// data (comparisons, cities, restaurants, photos). Pure: no React, no network, no store reads,
// so the same object drives the on-screen tri-fold, the print sheet, the PNG export and the tests.
import { findComparison, type DiffItem, type Severity } from '../data/comparisons';
import { findCity, restaurantsFor } from '../data/cities';
import { findCountry } from '../data/countries';
import { formatAmount, SAMPLE_RATES_PER_USD } from '../data/money';
import { corsHeroUrls } from '../data/brochureHeroes';
import { attractionPhotos, eventPhotos } from '../data/photos';
import type { Diet, PhotoSource } from '../data/tokyo';
import { bt } from '../i18n/brochure';
import type { Language } from '../i18n/strings';

export type BrochureFact = { key: 'currency' | 'emergency' | 'airport' | 'transit'; label: string; value: string; note?: string };
export type BrochureNote = { title: string; detail?: string; severity?: Severity };
export type BrochurePhrase = { local: string; pronunciation: string; meaning: string };
export type BrochureSpot = { name: string; kind: string; area?: string; price?: string; diets: string[] };

export type BrochureData = {
  lang: Language;
  home: { code: string; name: string };
  dest: { code: string; name: string; currency: string };
  city: string;
  title: string;
  tagline: string;
  route: string;
  hero: { photo: PhotoSource; kind: 'landmark' | 'event' } | null;
  /** 0–100 from the comparison, null when the pair has no comparison. */
  distance: number | null;
  distanceLabel: string | null;
  facts: BrochureFact[];
  hasCulture: boolean;
  shocks: BrochureNote[];
  dos: BrochureNote[];
  donts: BrochureNote[];
  phrases: BrochurePhrase[];
  familiar: string | null;
  greeting: string | null;
  tipping: string | null;
  localSpots: BrochureSpot[];
  familiarSpots: BrochureSpot[];
  fileName: string;
  /** Optional pre-made poster (e.g. a Gemini showcase) shown next to the live tri-fold. */
  staticImage: PhotoSource | null;
};

/**
 * Drop-in slot for static showcase brochures (see docs/BROCHURE_GEMINI_PROMPTS.md), keyed `HOME_DEST`:
 *   AZ_JP: require('../../assets/brochures/AZ_JP.png'),
 * The viewer then offers a "Poster" toggle for that pair. Empty until such images are added.
 */
export const staticBrochures: Record<string, PhotoSource> = {};

const severityOrder: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
const bySeverity = <T extends { severity?: Severity }>(items: T[]) =>
  [...items].sort((a, b) => severityOrder[a.severity ?? 'low'] - severityOrder[b.severity ?? 'low']);

/** First photo whose key belongs to the country (`JP-senso`, `JP-p1`, …). */
const photoFor = (table: Record<string, PhotoSource>, code: string): PhotoSource | undefined => {
  const key = Object.keys(table).find((k) => k.startsWith(`${code}-`));
  return key ? coverPhoto(table[key]) : undefined;
};

/**
 * Commons links redirect without CORS headers, so the PNG export could not draw them; swap in the
 * pre-resolved thumbnail (./data/brochureHeroes). A Commons link with no resolved thumbnail is
 * dead (404 at build time) and is dropped, so the cover falls back to its typographic design.
 */
function coverPhoto(photo: PhotoSource): PhotoSource | undefined {
  const uri = typeof photo === 'object' && photo && 'uri' in photo ? photo.uri : undefined;
  if (typeof uri !== 'string' || !uri.includes('commons.wikimedia.org/wiki/Special:FilePath/')) return photo;
  const resolved = corsHeroUrls[uri];
  return resolved ? { uri: resolved } : undefined;
}

/** Rounds a converted rate to something readable: 93.8, 0.62, 1 600. */
function niceRate(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return '';
  const digits = v >= 100 ? 0 : v >= 10 ? 1 : v >= 1 ? 2 : 3;
  const [int, dec] = v.toFixed(digits).split('.');
  const spaced = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return dec && Number(dec) !== 0 ? `${spaced},${dec.replace(/0+$/, '')}` : spaced;
}

const LOCAL_LIMIT = 3;
const FAMILIAR_LIMIT = 2;

export function buildBrochureData(homeCode: string, destCode: string, lang: Language): BrochureData {
  const homeCountry = findCountry(homeCode);
  const destCountry = findCountry(destCode);
  const home = { code: homeCountry.code, name: homeCountry.name[lang] };
  const dest = { code: destCountry.code, name: destCountry.name[lang], currency: destCountry.currency };
  const city = findCity(dest.code);
  const cityName = city.name[lang];
  const cmp = findComparison(home.code, dest.code);
  const t = (k: Parameters<typeof bt>[1], vars?: Record<string, string | number>) => bt(lang, k, vars);

  // Quick facts
  const facts: BrochureFact[] = [];
  const homeRate = SAMPLE_RATES_PER_USD[homeCountry.currency];
  const destRate = SAMPLE_RATES_PER_USD[dest.currency];
  const rate = homeRate && destRate && homeCountry.currency !== dest.currency ? niceRate(destRate / homeRate) : '';
  facts.push({
    key: 'currency', label: t('currency'), value: dest.currency,
    note: rate ? t('rate', { from: homeCountry.currency, value: `${rate} ${dest.currency}` }) : undefined,
  });
  if (city.emergency) facts.push({ key: 'emergency', label: t('emergency'), value: city.emergency });
  if (city.airport) facts.push({ key: 'airport', label: t('airport'), value: `${cityName} · ${city.airport}` });
  const fareLocal = destRate && city.fareUsd > 0 ? formatAmount(city.fareUsd * destRate, dest.currency) : '';
  facts.push({
    key: 'transit', label: t('gettingAround'), value: t(city.transit === 'metro' ? 'metro' : 'bus'),
    note: fareLocal ? t('fare', { price: fareLocal }) : undefined,
  });

  // Culture
  const groupItems = (key: 'taboos' | 'etiquette' | 'rules'): DiffItem[] => cmp?.groups.find((g) => g.key === key)?.items ?? [];
  const note = (it: DiffItem, withDetail: boolean): BrochureNote => ({
    title: it.title[lang], detail: withDetail ? it.detail[lang] : undefined, severity: it.severity,
  });
  const shocks = cmp ? bySeverity(cmp.shocks).slice(0, 3).map((it) => note(it, true)) : [];
  const dos = bySeverity(groupItems('etiquette')).slice(0, 3).map((it) => note(it, false));
  const donts = bySeverity([...groupItems('taboos'), ...groupItems('rules')]).slice(0, 3).map((it) => note(it, false));
  const phrases = (cmp?.tips.phrases ?? []).slice(0, 2).map((p) => ({ local: p.local, pronunciation: p.pronunciation, meaning: p.meaning[lang] }));

  // Food: real places first (those have a neighbourhood), then dish guides.
  const dietLabel = (d: Diet) => t(d);
  const spot = (r: ReturnType<typeof restaurantsFor>[number]): BrochureSpot => ({
    name: r.name,
    kind: r.kind[lang],
    area: r.area,
    price: r.price ? `≈${formatAmount(r.price.amount, r.price.currency).replace(` ${r.price.currency}`, '')}${r.price.max ? `–${formatAmount(r.price.max, r.price.currency)}` : ` ${r.price.currency}`}` : undefined,
    diets: r.diets.map(dietLabel),
  });
  const all = restaurantsFor(home.code, dest.code, lang).filter((r) => r.name.trim().length > 0);
  const familiarSpots = all.filter((r) => r.mode === 'familiar' && r.area).slice(0, FAMILIAR_LIMIT).map(spot);
  const locals = all.filter((r) => r.mode === 'local');
  const localLimit = LOCAL_LIMIT + (familiarSpots.length ? 0 : 1);
  const localSpots = [...locals.filter((r) => r.area), ...locals.filter((r) => !r.area)].slice(0, localLimit).map(spot);

  const distance = cmp ? Math.max(0, Math.min(100, Math.round(cmp.distance))) : null;
  const landmark = photoFor(attractionPhotos, dest.code);
  const eventPhoto = landmark ? undefined : photoFor(eventPhotos, dest.code);

  return {
    lang,
    home,
    dest,
    city: cityName,
    title: dest.name,
    tagline: t('tagline', { city: cityName }),
    route: t('forTravellers', { home: home.name, dest: dest.name }),
    hero: landmark ? { photo: landmark, kind: 'landmark' } : eventPhoto ? { photo: eventPhoto, kind: 'event' } : null,
    distance,
    distanceLabel: distance == null ? null : t(distance < 35 ? 'gapLow' : distance < 65 ? 'gapMid' : 'gapHigh'),
    facts,
    hasCulture: Boolean(cmp && (shocks.length || dos.length || donts.length)),
    shocks,
    dos,
    donts,
    phrases,
    familiar: cmp?.similarities[0]?.title[lang] ?? null,
    greeting: cmp?.tips.greeting[lang] ?? null,
    tipping: cmp?.tips.tipping[lang] ?? null,
    localSpots,
    familiarSpots,
    fileName: `zeroshock-${home.code.toLowerCase()}-to-${dest.code.toLowerCase()}-brochure.png`,
    staticImage: staticBrochures[`${home.code}_${dest.code}`] ?? null,
  };
}

/** Plain-text summary for Share / clipboard. */
export function formatBrochureShareText(d: BrochureData, url?: string): string {
  const t = (k: Parameters<typeof bt>[1]) => bt(d.lang, k);
  const lines = [`ZeroShock · ${t('docTitle')}`, `${d.route} · ${d.city}`, d.tagline];
  if (d.shocks.length) {
    lines.push('', `${t('shareShocks')}:`, ...d.shocks.map((s) => `• ${s.title}`));
  }
  if (d.donts.length) {
    lines.push('', `${t('dontLabel')}:`, ...d.donts.map((s) => `• ${s.title}`));
  }
  const spots = [...d.localSpots, ...d.familiarSpots];
  if (spots.length) {
    lines.push('', `${t('shareEat')}:`, ...spots.map((s) => `• ${s.name}${s.area ? ` (${s.area})` : ''} · ${s.kind}`));
  }
  const fact = (key: BrochureFact['key']) => d.facts.find((f) => f.key === key);
  const facts = [fact('currency'), fact('emergency')].filter(Boolean).map((f) => `${f!.label}: ${f!.value}`);
  if (facts.length) lines.push('', facts.join(' · '));
  if (url) lines.push('', `${t('shareMore')}: ${url}`);
  return lines.join('\n');
}
