import i18n from '../i18n';
import { formatMoney, convert, toUsd, currencyFor, currencySymbol, RATES } from './currency';

const nbsp = (s: string) => s.replace(/\s/g, ' ');

describe('currency follows the language', () => {
  afterEach(() => { i18n.changeLanguage('en'); });

  it('English shows US dollars', () => {
    expect(formatMoney(12.5)).toBe('$12.50');
    expect(currencyFor('en')).toBe('USD');
  });
  it('German shows euros, Polish shows złoty', () => {
    expect(nbsp(formatMoney(10, 'de'))).toBe(nbsp(new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(10 * RATES.EUR)));
    expect(formatMoney(10, 'de')).toContain('€');
    expect(formatMoney(10, 'pl')).toContain('zł');
    expect(currencySymbol('pl')).toBe('zł');
  });
  it('uses the current i18n language by default and updates on change', async () => {
    const usd = formatMoney(100);
    await i18n.changeLanguage('pl');
    expect(formatMoney(100)).not.toBe(usd);
    expect(formatMoney(100)).toContain('zł');
  });
  it('converts to the display currency and back', () => {
    expect(convert(100, 'pl')).toBeCloseTo(100 * RATES.PLN);
    expect(toUsd(convert(42, 'pl'), 'pl')).toBeCloseTo(42);
    expect(convert(5, 'en')).toBe(5);
  });
  it('money variables in translated text follow the language', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('hero.freeDeliveryText')).toContain('$100');
    await i18n.changeLanguage('pl');
    expect(i18n.t('hero.freeDeliveryText')).toContain('zł');
    expect(i18n.t('hero.freeDeliveryText')).not.toContain('$');
  });
});
