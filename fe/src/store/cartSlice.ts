import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CartItem, Product } from '../types';

interface CartState {
  items: CartItem[];
}

const initialState: CartState = { items: [] };

/** Returns true when a product is purchasable */
export const isInStock = (p: Pick<Product, 'stock' | 'status'>): boolean => {
  if (p.status === 'out_of_stock' || p.status === 'inactive' || p.status === 'draft') return false;
  return (p.stock ?? 1) > 0;
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<Product>) {
      const product = action.payload;
      if (!isInStock(product)) return; // silently reject out-of-stock

      const existing = state.items.find((i) => i.id === product.id);
      if (existing) {
        // Cap at available stock
        const maxStock = product.stock ?? Infinity;
        existing.quantity = Math.min(existing.quantity + 1, maxStock);
      } else {
        state.items.push({ ...product, quantity: 1 });
      }
    },
    removeFromCart(state, action: PayloadAction<number>) {
      state.items = state.items.filter((i) => i.id !== action.payload);
    },
    updateQuantity(state, action: PayloadAction<{ id: number; quantity: number }>) {
      const item = state.items.find((i) => i.id === action.payload.id);
      if (item) {
        const maxStock = (item as CartItem & Product).stock ?? Infinity;
        item.quantity = Math.min(Math.max(1, action.payload.quantity), maxStock);
      }
    },
    clearCart(state) {
      state.items = [];
    },
    /** Replace the cart (used when another tab changes it, or on restore). */
    setCart(state, action: PayloadAction<CartItem[]>) {
      state.items = action.payload;
    },
    /**
     * Reconcile saved cart lines with the live catalogue: refresh price / name / image / stock,
     * drop products that no longer exist or can't be bought, and clamp quantities to stock.
     */
    syncCartWithCatalog(state, action: PayloadAction<Product[]>) {
      const byId = new Map(action.payload.map((p) => [String(p.id), p]));
      state.items = state.items.flatMap((line) => {
        const live = byId.get(String(line.id));
        if (!live || !isInStock(live)) return [];
        const max = live.stock ?? Infinity;
        return [{ ...line, ...live, quantity: Math.min(line.quantity, max) }];
      });
    },
  },
});

export const { addToCart, removeFromCart, updateQuantity, clearCart, setCart, syncCartWithCatalog } = cartSlice.actions;
export default cartSlice.reducer;
