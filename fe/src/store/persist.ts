/**
 * Cart + wishlist survive a refresh (and are shared between tabs) via localStorage.
 *
 * Defensive on purpose: storage can be disabled (private mode), full, or hold garbage from an
 * older version — in all of those cases the app just starts with an empty cart.
 */
import type { CartItem, Product } from '../types';

export const STORAGE_KEY = 'vf_state_v1';
const MAX_AGE_MS = 30 * 24 * 3600 * 1000; // a forgotten cart is dropped after 30 days

export interface PersistedState {
  cart?: { items: CartItem[] };
  wishlist?: { items: Product[] };
}

const isId = (v: unknown) => typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v));
const isProduct = (p: any): p is Product =>
  !!p && isId(p.id) && typeof p.name === 'string' && typeof p.price === 'number' && Number.isFinite(p.price) && p.price >= 0;

export const sanitizeCart = (raw: unknown): CartItem[] =>
  (Array.isArray(raw) ? raw : [])
    .filter((i): i is CartItem => isProduct(i) && Number.isInteger((i as any).quantity) && (i as any).quantity >= 1)
    .map((i) => ({ ...i, quantity: Math.min(i.quantity, i.stock ?? 99) || 1 }));

export const sanitizeWishlist = (raw: unknown): Product[] => (Array.isArray(raw) ? raw.filter(isProduct) : []);

export const loadPersisted = (storage: Pick<Storage, 'getItem'> = window.localStorage): PersistedState => {
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
    if (!parsed || parsed.v !== 1) return {};
    if (typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt > MAX_AGE_MS) return {};
    return {
      cart: { items: sanitizeCart(parsed.cart) },
      wishlist: { items: sanitizeWishlist(parsed.wishlist) },
    };
  } catch {
    return {};
  }
};

interface StoreLike {
  getState: () => { cart: { items: CartItem[] }; wishlist: { items: Product[] } };
  subscribe: (fn: () => void) => () => void;
  dispatch: (a: any) => any;
}

/** Writes on change (coalesced to one write per tick) and pulls in changes made in other tabs. */
export const attachPersistence = (
  store: StoreLike,
  hydrate: (s: PersistedState) => void,
  storage: Pick<Storage, 'getItem' | 'setItem'> = window.localStorage,
): (() => void) => {
  let last = '';
  let queued = false;
  const write = () => {
    queued = false;
    const s = store.getState();
    const json = JSON.stringify({ v: 1, savedAt: Date.now(), cart: s.cart.items, wishlist: s.wishlist.items });
    const comparable = JSON.stringify([s.cart.items, s.wishlist.items]);
    if (comparable === last) return;
    last = comparable;
    try { storage.setItem(STORAGE_KEY, json); } catch { /* quota / disabled: keep working in memory */ }
  };
  const unsub = store.subscribe(() => { if (!queued) { queued = true; Promise.resolve().then(write); } });

  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || e.newValue === null) return;
    const incoming = loadPersisted({ getItem: () => e.newValue });
    last = JSON.stringify([incoming.cart?.items ?? [], incoming.wishlist?.items ?? []]); // don't echo it back
    hydrate(incoming);
  };
  window.addEventListener('storage', onStorage);
  return () => { unsub(); window.removeEventListener('storage', onStorage); };
};
