import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import cartReducer, { setCart } from './cartSlice';
import wishlistReducer, { setWishlist } from './wishlistSlice';
import uiReducer from './uiSlice';
import { loadPersisted, attachPersistence } from './persist';

const canPersist = typeof window !== 'undefined' && process.env.NODE_ENV !== 'test';

const rootReducer = combineReducers({ cart: cartReducer, wishlist: wishlistReducer, ui: uiReducer });

export const store = configureStore({
  reducer: rootReducer,
  preloadedState: canPersist ? (loadPersisted() as any) : undefined,
});

if (canPersist) {
  attachPersistence(store, (s) => {
    if (s.cart) store.dispatch(setCart(s.cart.items));
    if (s.wishlist) store.dispatch(setWishlist(s.wishlist.items));
  });
}

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Typed hooks — use these throughout the app instead of plain useDispatch/useSelector
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
