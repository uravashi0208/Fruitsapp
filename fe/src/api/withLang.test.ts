import { withLang } from './client';

describe('withLang', () => {
  it('adds ?lang= for translated content in non-English languages', () => {
    expect(withLang('/api/products', 'de')).toBe('/api/products?lang=de');
    expect(withLang('/api/products?limit=200', 'pl')).toBe('/api/products?limit=200&lang=pl');
    expect(withLang('/api/products/red-apple', 'de-AT')).toBe('/api/products/red-apple?lang=de');
    expect(withLang('/api/faqs', 'de')).toBe('/api/faqs?lang=de');
  });
  it('leaves English, other endpoints and admin calls alone', () => {
    expect(withLang('/api/products', 'en')).toBe('/api/products');
    expect(withLang('/api/orders/my', 'de')).toBe('/api/orders/my');
    expect(withLang('/api/auth/login', 'de')).toBe('/api/auth/login');
    expect(withLang('/api/admin/products', 'de')).toBe('/api/admin/products');
    expect(withLang('/api/products?lang=pl', 'de')).toBe('/api/products?lang=pl');
  });
});
