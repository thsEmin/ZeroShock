import { useAppStore } from '../state/useAppStore';
import { dictionaries, type StringKey, type Language } from './strings';

export { languages } from './strings';
export type { Language, StringKey } from './strings';

/** Returns `t(key)` for the current app language plus the language code. */
export function useT() {
  const lang = useAppStore((s) => s.language);
  const dict = dictionaries[lang];
  const t = (key: StringKey) => dict[key] ?? dictionaries.az[key];
  /** t() with {placeholders}: tf('stepOf', { a: 1, b: 4 }) */
  const tf = (key: StringKey, vars: Record<string, string | number>) =>
    t(key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  return { t, tf, lang };
}

/** Pick the current language from a `{ az, en, ru }` content object. */
export function pick<T extends Record<Language, string>>(value: T, lang: Language): string {
  return value[lang] ?? value.en ?? value.az;
}
