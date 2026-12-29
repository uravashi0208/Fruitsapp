import React from 'react';
import ShopPage from './ShopPage';
import { renderWithProviders, screen, fireEvent, waitFor } from '../test-utils';
import { product } from '../test-utils';

jest.mock('../hooks/useApi', () => {
  const rows = [
    { id: 'a', name: 'Red Apple', category: 'fruits', price: 3, stock: 5, rating: 4, reviews: 1, image: '', description: '', status: 'active' },
    { id: 'b', name: 'Kale', category: 'vegetables', price: 6, stock: 0, rating: 5, reviews: 1, image: '', description: '', status: 'active' },
    { id: 'c', name: 'Mango Juice', category: 'juice', price: 12, stock: 9, rating: 3, reviews: 1, image: '', description: '', status: 'active' },
  ];
  return { useProducts: (p: any = {}) => ({ data: p.category ? rows.filter((r) => r.category === p.category) : rows, loading: false, error: null }) };
});
jest.mock('../components/motion/SplitText', () => ({ SplitText: ({ children }: any) => <h1>{children}</h1> }));
jest.mock('../hooks/useFloatPreview', () => ({ useFloatPreview: () => ({ show: () => {}, hide: () => {}, node: null }) }));
void product;

const names = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);

describe('ShopPage filters', () => {
  it('start from the URL (shareable links)', () => {
    renderWithProviders(<ShopPage />, { route: '/shop?q=apple' });
    expect(names()).toEqual(['Red Apple']);
    expect((screen.getByLabelText('Search products') as HTMLInputElement).value).toBe('apple');
  });

  it('"in stock only" hides sold-out products', () => {
    renderWithProviders(<ShopPage />, { route: '/shop' });
    expect(names()).toContain('Kale');
    fireEvent.click(screen.getByRole('switch', { name: 'In stock only' }));
    expect(names()).not.toContain('Kale');
    expect(names()).toHaveLength(2);
  });

  it('sort by price descending, and the "reset" button clears the empty state', async () => {
    renderWithProviders(<ShopPage />, { route: '/shop?sort=2' });
    expect(names()).toEqual(['Mango Juice', 'Kale', 'Red Apple']);
    fireEvent.change(screen.getByLabelText('Search products'), { target: { value: 'zzz' } });
    await waitFor(() => expect(screen.getByText('Nothing matches')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    await waitFor(() => expect(names()).toHaveLength(3));
  });

  it('ignores junk in the URL instead of breaking', () => {
    renderWithProviders(<ShopPage />, { route: '/shop?min=abc&sort=99&category=nope' });
    expect(names()).toHaveLength(3);
  });
});
