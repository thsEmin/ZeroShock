import { useRates } from '../state/useRates';

// Sample exchange rates (units per 1 USD), used until live rates arrive from the backend.
// Taken from the live source in November 2026; sample prices in ./cities are built on them.
export const SAMPLE_RATES_PER_USD: Record<string, number> = {
  USD: 1, AZN: 1.7, JPY: 159.5, EUR: 0.9136, TRY: 50.77, GBP: 0.763, CNY: 6.671, THB: 33.95, AED: 3.672,
  EGP: 54.82, MAD: 10.02, ZAR: 17.36, TND: 3.072, KES: 130.2, CAD: 1.424, MXN: 19.63, CUP: 24, DOP: 60.04,
  BRL: 5.584, ARS: 1601, PEN: 3.464, COP: 3575, CLP: 1040, AUD: 1.504, NZD: 1.829, FJD: 2.296, PGK: 4.542, WST: 2.792,
};

const ZERO_DECIMALS = new Set(['JPY', 'CLP', 'COP', 'KES', 'ARS']);

export function convert(amount: number, from: string, to: string): number {
  const live = useRates.getState().rates;
  const a = live[from] ?? SAMPLE_RATES_PER_USD[from];
  const b = live[to] ?? SAMPLE_RATES_PER_USD[to];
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
