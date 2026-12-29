import i18n from '../i18n';

const LOCALES: Record<string, string> = { en: 'en-US', de: 'de-DE', pl: 'pl-PL' };
/** BCP-47 locale for Intl / toLocaleDateString, following the selected UI language. */
export const dateLocale = (): string => LOCALES[(i18n.language || 'en').slice(0, 2)] ?? 'en-US';
