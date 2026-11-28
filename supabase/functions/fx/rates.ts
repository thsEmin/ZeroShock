// Currencies the app uses (keep in step with mobile/src/data/money.ts).
export const CURRENCIES = [
  'USD', 'AZN', 'JPY', 'EUR', 'TRY', 'GBP', 'CNY', 'THB', 'AED', 'EGP', 'MAD', 'ZAR', 'TND', 'KES', 'CAD', 'MXN',
  'CUP', 'DOP', 'BRL', 'ARS', 'PEN', 'COP', 'CLP', 'AUD', 'NZD', 'FJD', 'PGK', 'WST',
];

/** The app's currencies from a provider answer, or null if the answer is not usable. */
export function pickRates(body: unknown): Record<string, number> | null {
  const b = body as { result?: string; base_code?: string; rates?: Record<string, unknown> } | null;
  if (b?.result !== 'success' || b.base_code !== 'USD' || !b.rates) return null;
  const out: Record<string, number> = {};
  for (const code of CURRENCIES) {
    const rate = b.rates[code];
    if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) out[code] = rate;
  }
  return out.USD === 1 && out.AZN ? out : null;
}
