import React from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import cartReducer from '../store/cartSlice';
import wishlistReducer from '../store/wishlistSlice';
import uiReducer from '../store/uiSlice';
import { Product } from '../types';

export const makeStore = (preloaded: any = {}) =>
  configureStore({
    reducer: combineReducers({ cart: cartReducer, wishlist: wishlistReducer, ui: uiReducer }),
    preloadedState: preloaded,
  });

export const product = (over: Partial<Product> = {}): Product => ({
  id: 1, name: 'Red Apple', category: 'fruits', price: 10, image: '', rating: 4.5, reviews: 12,
  description: 'Crisp and sweet', stock: 20, status: 'active', ...over,
});

/** Render inside a fresh Redux store + MemoryRouter. */
export function renderWithProviders(
  ui: React.ReactElement,
  { preloadedState, route = '/', ...options }: { preloadedState?: any; route?: string } & Omit<RenderOptions, 'wrapper'> = {},
) {
  const store = makeStore(preloadedState);
  const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <Provider store={store}><MemoryRouter initialEntries={[route]}>{children}</MemoryRouter></Provider>
  );
  return { store, ...render(ui, { wrapper: Wrapper, ...options }) };
}

export * from '@testing-library/react';
