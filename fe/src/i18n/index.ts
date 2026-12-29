/**
 * i18n — English, German, Polish.
 * Language order: saved choice → browser language → English. Missing keys fall back to English,
 * so a half-translated page is never blank.
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import de from './locales/de.json';
import pl from './locales/pl.json';
import { formatMoney, currencySymbol } from '../utils/currency';

export const LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'pl', label: 'Polski', short: 'PL' },
] as const;
export type LangCode = (typeof LANGUAGES)[number]['code'];
const STORAGE_KEY = 'vf_lang';
const supported = (c?: string | null): c is LangCode => !!c && LANGUAGES.some((l) => l.code === c);

export const detectLanguage = (): LangCode => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (supported(saved)) return saved;
  } catch { /* storage unavailable */ }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : 'en').slice(0, 2).toLowerCase();
  return supported(nav) ? nav : 'en';
};

const applyDocLang = (lng: string) => { if (typeof document !== 'undefined') document.documentElement.lang = lng; };

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, de: { translation: de }, pl: { translation: pl } },
  lng: process.env.NODE_ENV === 'test' ? 'en' : detectLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
});
/** Variables every translation string can use: money amounts in the current currency. */
const setMoneyVars = (lng: string) => {
  (i18n.options.interpolation as any).defaultVariables = { free: formatMoney(100, lng), one: formatMoney(1, lng), symbol: currencySymbol(lng) };
};
setMoneyVars(i18n.language);
applyDocLang(i18n.language);
i18n.on('languageChanged', (lng) => {
  setMoneyVars(lng);
  applyDocLang(lng);
  try { window.localStorage.setItem(STORAGE_KEY, lng); } catch { /* ignore */ }
});

export default i18n;
