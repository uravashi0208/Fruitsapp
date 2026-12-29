import { configureStore, combineReducers } from '@reduxjs/toolkit';
import cartReducer, { addToCart, setCart, syncCartWithCatalog } from './cartSlice';
import wishlistReducer, { toggleWishlist, setWishlist } from './wishlistSlice';
import { STORAGE_KEY, loadPersisted, attachPersistence, sanitizeCart } from './persist';
import { product } from '../test-utils';

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), raw: m };
};
const build = (storage = memoryStorage(), preload?: any) => {
  const store = configureStore({ reducer: combineReducers({ cart: cartReducer, wishlist: wishlistReducer }), preloadedState: preload });
  const detach = attachPersistence(store as any, (s) => { if (s.cart) store.dispatch(setCart(s.cart.items)); if (s.wishlist) store.dispatch(setWishlist(s.wishlist.items)); }, storage);
  return { store, storage, detach };
};
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('cart persistence', () => {
  it('writes the cart to storage after a change and restores it on the next "visit"', async () => {
    const a = build();
    a.store.dispatch(addToCart(product({ id: 1 as any, name: 'Apple', price: 3 })));
    a.store.dispatch(addToCart(product({ id: 1 as any, name: 'Apple', price: 3 })));
    await flush();
    expect(a.storage.raw.has(STORAGE_KEY)).toBe(true);

    const restored = loadPersisted(a.storage);
    expect(restored.cart!.items).toHaveLength(1);
    expect(restored.cart!.items[0]).toMatchObject({ name: 'Apple', quantity: 2 });

    const b = build(memoryStorage(), restored);          // "refresh"
    expect(b.store.getState().cart.items[0].quantity).toBe(2);
  });

  it('persists the wishlist too', async () => {
    const a = build();
    a.store.dispatch(toggleWishlist(product({ id: 7 as any, name: 'Kale' })));
    await flush();
    expect(loadPersisted(a.storage).wishlist!.items.map((p) => p.name)).toEqual(['Kale']);
  });

  it('ignores corrupt JSON, wrong versions and expired carts', () => {
    const s = memoryStorage();
    s.setItem(STORAGE_KEY, '{not json');
    expect(loadPersisted(s)).toEqual({});
    s.setItem(STORAGE_KEY, JSON.stringify({ v: 99, cart: [] }));
    expect(loadPersisted(s)).toEqual({});
    s.setItem(STORAGE_KEY, JSON.stringify({ v: 1, savedAt: Date.now() - 40 * 86400000, cart: [product({ quantity: 1 } as any)] }));
    expect(loadPersisted(s)).toEqual({});
  });

  it('drops malformed lines instead of crashing the cart', () => {
    const ok = { ...product({ id: 1 as any }), quantity: 2 };
    const lines = sanitizeCart([ok, { id: 2 }, null, 'x', { ...ok, id: 3, quantity: 0 }, { ...ok, id: 4, price: -1 }, { ...ok, id: 5, quantity: 1.5 }]);
    expect(lines.map((l) => l.id)).toEqual([1]);
  });

  it('clamps a restored quantity to the stock on the line', () => {
    expect(sanitizeCart([{ ...product({ id: 1 as any, stock: 3 }), quantity: 50 }])[0].quantity).toBe(3);
  });

  it('survives storage that throws (private mode / quota)', async () => {
    const throwing = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
    const a = build(throwing as any);
    expect(() => a.store.dispatch(addToCart(product()))).not.toThrow();
    await flush();
    expect(a.store.getState().cart.items).toHaveLength(1);
  });

  it('picks up a change made in another tab', () => {
    const a = build();
    const other = { v: 1, savedAt: Date.now(), cart: [{ ...product({ id: 9 as any, name: 'Pear' }), quantity: 4 }], wishlist: [] };
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: JSON.stringify(other) }));
    expect(a.store.getState().cart.items[0]).toMatchObject({ name: 'Pear', quantity: 4 });
    a.detach();
  });
});

describe('syncCartWithCatalog', () => {
  const line = (over: any) => ({ ...product(over), quantity: over.quantity ?? 1 });
  const run = (items: any[], live: any[]) => cartReducer({ items }, syncCartWithCatalog(live)).items;

  it('refreshes a stale price and name', () => {
    const out = run([line({ id: 1 as any, price: 5, name: 'Old' })], [product({ id: 1 as any, price: 7, name: 'New' })]);
    expect(out[0]).toMatchObject({ price: 7, name: 'New', quantity: 1 });
  });
  it('removes products that vanished or are sold out', () => {
    const out = run([line({ id: 1 as any }), line({ id: 2 as any }), line({ id: 3 as any })], [product({ id: 1 as any }), product({ id: 3 as any, stock: 0 })]);
    expect(out.map((l) => l.id)).toEqual([1]);
  });
  it('clamps quantity to the live stock', () => {
    expect(run([line({ id: 1 as any, quantity: 9 })], [product({ id: 1 as any, stock: 4 })])[0].quantity).toBe(4);
  });
  it('matches ids across string/number', () => {
    expect(run([line({ id: 1 as any })], [product({ id: '1' as any })])).toHaveLength(1);
  });
});
