import i18n from 'i18next';

/**
 * Display currency follows the interface language: English → USD, German → EUR, Polish → PLN.
 * Catalogue prices are stored in USD. Other currencies are converted for DISPLAY with the rates
 * below (override with REACT_APP_FX_EUR / REACT_APP_FX_PLN = units of that currency per 1 USD).
 */
export type Currency = 'USD' | 'EUR' | 'PLN';

const num = (v: string | undefined, fallback: number) => {
  const n = parseFloat(v || '');
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const RATES: Record<Currency, number> = {
  USD: 1,
  EUR: num(process.env.REACT_APP_FX_EUR, 0.85),
  PLN: num(process.env.REACT_APP_FX_PLN, 3.65),
};

const BY_LANG: Record<string, { currency: Currency; locale: string }> = {
  en: { currency: 'USD', locale: 'en-US' },
  de: { currency: 'EUR', locale: 'de-DE' },
  pl: { currency: 'PLN', locale: 'pl-PL' },
};

const cfg = (lang?: string) => BY_LANG[(lang || i18n.language || 'en').slice(0, 2)] || BY_LANG.en;

export const currencyFor = (lang?: string): Currency => cfg(lang).currency;

/** USD → the display currency (unrounded). */
export const convert = (usd: number, lang?: string): number => Number(usd) * RATES[cfg(lang).currency];

/** Display currency → USD (used by price filters). */
export const toUsd = (amount: number, lang?: string): number => Number(amount) / RATES[cfg(lang).currency];

export const formatMoney = (usd: number, lang?: string): string => {
  const { currency, locale } = cfg(lang);
  const value = Number.isFinite(Number(usd)) ? convert(usd, lang) : 0;
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
};

/** "$", "€" or "zł" — for input labels. */
export const currencySymbol = (lang?: string): string => {
  const { currency, locale } = cfg(lang);
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(0).find((p) => p.type === 'currency')?.value || currency;
};
