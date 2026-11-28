// Sample exchange rates (units per 1 USD). Replaced by a live FX API on the backend later.
export const SAMPLE_RATES_PER_USD: Record<string, number> = {
  USD: 1, AZN: 1.7, JPY: 150, EUR: 0.92, TRY: 34, GBP: 0.79, CNY: 7.2, THB: 35, AED: 3.67,
  EGP: 49, MAD: 10, ZAR: 18, TND: 3.1, KES: 129, CAD: 1.37, MXN: 18, CUP: 24, DOP: 60,
  BRL: 5.6, ARS: 1000, PEN: 3.8, COP: 4100, CLP: 950, AUD: 1.52, NZD: 1.67, FJD: 2.25, PGK: 3.9, WST: 2.7,
};

const ZERO_DECIMALS = new Set(['JPY', 'CLP', 'COP', 'KES', 'ARS']);

export function convert(amount: number, from: string, to: string): number {
  const a = SAMPLE_RATES_PER_USD[from];
  const b = SAMPLE_RATES_PER_USD[to];
  if (!a || !b) return NaN;
  return (amount / a) * b;
}

export function formatAmount(amount: number, currency: string): string {
  const digits = ZERO_DECIMALS.has(currency) ? 0 : amount < 100 ? 1 : 0;
  const fixed = amount.toFixed(digits);
  const [int, dec] = fixed.split('.');
  const spaced = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${spaced}${dec && dec !== '0' ? ',' + dec : ''} ${currency}`;
}

export type Price = { amount: number; currency: string; max?: number; approx?: boolean };

/** "≈2 100 JPY · ≈24 AZN" — the universal price pill text. */
export function priceLabel(p: Price, second: string, freeLabel: string): string {
  if (p.amount === 0 && !p.max) return freeLabel;
  const pre = p.approx ? '≈' : '';
  const local = p.max
    ? `${pre}${formatAmount(p.amount, p.currency).replace(` ${p.currency}`, '')}–${formatAmount(p.max, p.currency)}`
    : `${pre}${formatAmount(p.amount, p.currency)}`;
  if (second === p.currency) return local;
  const lo = convert(p.amount, p.currency, second);
  const conv = p.max
    ? `≈${Math.round(lo)}–${formatAmount(Math.round(convert(p.max, p.currency, second)), second)}`
    : `≈${formatAmount(lo, second)}`;
  return `${local} · ${conv}`;
}
