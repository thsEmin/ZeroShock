// Pre-generated cultural comparisons, bundled so they work offline and without a backend.
// `comparisons.json` is generated from `country pairs/` — edit those files, then `npm run data`.
import type { Language } from '../i18n/strings';
import data from './comparisons.json';

type L = Record<Language, string>;

export type Severity = 'high' | 'medium' | 'low';
export type Entry = { title: L; detail: L };
export type DiffItem = Entry & { severity: Severity };
export type DiffGroup = { key: 'taboos' | 'etiquette' | 'rules'; items: DiffItem[] };
export type Phrase = { local: string; pronunciation: string; meaning: L };

export type Comparison = {
  home: string;
  dest: string;
  distance: number; // 0–100, how far apart the two cultures are
  groups: DiffGroup[];
  shocks: DiffItem[];
  similarities: Entry[];
  tips: { greeting: L; tipping: L; phrases: Phrase[] };
};

// The build script validates the shape, which TypeScript can't infer from JSON.
const comparisons = data as unknown as Record<string, Comparison | undefined>;

export const findComparison = (home: string, dest: string): Comparison | null => comparisons[`${home}_${dest}`] ?? null;
