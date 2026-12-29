import React from 'react';
import i18n, { detectLanguage } from './index';
import en from './locales/en.json';
import de from './locales/de.json';
import pl from './locales/pl.json';
import { LanguageSwitcher } from '../components/layout/LanguageSwitcher';
import CartPage from '../pages/CartPage';
import { renderWithProviders, screen, act, fireEvent } from '../test-utils';
import { product } from '../test-utils';

// Plural suffixes each language needs (CLDR): en one/other, de one/other, pl one/few/many/other.
const PLURAL = /_(zero|one|two|few|many|other)$/;
const flatten = (o: any, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
const base = (k: string) => k.replace(PLURAL, '');
const bases = (o: any) => new Set(flatten(o).map(base));

afterEach(async () => { await act(async () => { await i18n.changeLanguage('en'); }); window.localStorage.clear(); });

describe('translation files', () => {
  it.each([['de', de], ['pl', pl]])('%s has every key English has (and nothing extra)', (_n, loc) => {
    const want = bases(en), got = bases(loc);
    expect(Array.from(want).filter((k) => !got.has(k))).toEqual([]);
    expect(Array.from(got).filter((k) => !want.has(k))).toEqual([]);
  });

  it('keeps every {{placeholder}} intact in every language', () => {
    const vars = (s: string) => (s.match(/{{\s*\w+\s*}}/g) || []).sort().join();
    const flat = (o: any): Record<string, string> => Object.fromEntries(flatten(o).map((k) => [k, k.split('.').reduce((a: any, p) => a[p], o)]));
    const E = flat(en);
    for (const [name, loc] of [['de', de], ['pl', pl]] as const) {
      const L = flat(loc);
      for (const k of Object.keys(L)) {
        const enKey = E[k] !== undefined ? k : Object.keys(E).find((e) => base(e) === base(k))!;
        expect([name, k, vars(L[k])]).toEqual([name, k, vars(E[enKey])]);
      }
    }
  });
});

describe('language selection', () => {
  it('uses a saved choice, then the browser language, then English', () => {
    window.localStorage.setItem('vf_lang', 'pl');
    expect(detectLanguage()).toBe('pl');
    window.localStorage.setItem('vf_lang', 'xx');
    jest.spyOn(window.navigator, 'language', 'get').mockReturnValue('de-DE');
    expect(detectLanguage()).toBe('de');
    jest.spyOn(window.navigator, 'language', 'get').mockReturnValue('fr-FR');
    expect(detectLanguage()).toBe('en');
  });

  it('plural rules: Polish has one / few / many', () => {
    const t = i18n.getFixedT('pl');
    expect(t('nav.cart', { count: 1 })).toBe('Koszyk, 1 produkt');
    expect(t('nav.cart', { count: 3 })).toBe('Koszyk, 3 produkty');
    expect(t('nav.cart', { count: 5 })).toBe('Koszyk, 5 produktów');
    expect(i18n.getFixedT('en')('nav.cart', { count: 2 })).toBe('Cart, 2 items');
  });

  it('a missing key falls back to English instead of showing the key', async () => {
    i18n.addResource('en', 'translation', 'only.en', 'English only');
    expect(i18n.getFixedT('de')('only.en')).toBe('English only');
  });
});

describe('switching language in the UI', () => {
  it('the cart page re-renders in German and Polish, and the choice is remembered', async () => {
    const preloaded = { cart: { items: [{ ...product({ id: 1 as any, price: 10 }), quantity: 2 }] } };
    renderWithProviders(<><LanguageSwitcher /><CartPage /></>, { preloadedState: preloaded });
    expect(screen.getByRole('heading', { name: 'Order Summary' })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'de' } });
    expect(await screen.findByRole('heading', { name: 'Bestellübersicht' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('de');
    expect(window.localStorage.getItem('vf_lang')).toBe('de');

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'pl' } });
    expect(await screen.findByRole('heading', { name: 'Podsumowanie zamówienia' })).toBeInTheDocument();
    expect(screen.getByText('Suma częściowa (2 produkty)')).toBeInTheDocument(); // 2–4 → "few" in Polish
  });
});
