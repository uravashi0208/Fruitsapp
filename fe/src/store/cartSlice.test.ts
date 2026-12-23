import reducer, { addToCart, removeFromCart, updateQuantity, clearCart, isInStock } from './cartSlice';
import { product } from '../test-utils';

const empty = { items: [] };

describe('cartSlice', () => {
  it('adds a product with quantity 1, then increments on repeat', () => {
    let s = reducer(empty, addToCart(product()));
    expect(s.items).toHaveLength(1);
    expect(s.items[0].quantity).toBe(1);
    s = reducer(s, addToCart(product()));
    expect(s.items).toHaveLength(1);
    expect(s.items[0].quantity).toBe(2);
  });

  it('never exceeds available stock', () => {
    let s = reducer(empty, addToCart(product({ stock: 2 })));
    s = reducer(s, addToCart(product({ stock: 2 })));
    s = reducer(s, addToCart(product({ stock: 2 })));
    expect(s.items[0].quantity).toBe(2);
  });

  it.each([
    ['stock 0', { stock: 0 }],
    ['inactive', { status: 'inactive' as const }],
    ['out_of_stock', { status: 'out_of_stock' as const }],
  ])('rejects an unavailable product (%s)', (_label, over) => {
    expect(reducer(empty, addToCart(product(over))).items).toHaveLength(0);
  });

  it('clamps updateQuantity between 1 and stock', () => {
    let s = reducer(empty, addToCart(product({ stock: 5 })));
    s = reducer(s, updateQuantity({ id: 1, quantity: 99 }));
    expect(s.items[0].quantity).toBe(5);
    s = reducer(s, updateQuantity({ id: 1, quantity: -3 }));
    expect(s.items[0].quantity).toBe(1);
  });

  it('removes one item and clears everything', () => {
    let s = reducer(empty, addToCart(product({ id: 1 })));
    s = reducer(s, addToCart(product({ id: 2, name: 'Carrot' })));
    s = reducer(s, removeFromCart(1));
    expect(s.items.map((i) => i.id)).toEqual([2]);
    expect(reducer(s, clearCart()).items).toEqual([]);
  });

  it('isInStock treats a missing stock figure as available', () => {
    expect(isInStock({ stock: undefined, status: 'active' })).toBe(true);
  });
});
