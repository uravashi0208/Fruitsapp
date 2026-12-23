import { screen, fireEvent } from '@testing-library/react';
import CartPage from './CartPage';
import { renderWithProviders, product } from '../test-utils';

jest.mock('../api/storefront', () => ({ couponsApi: { apply: jest.fn() }, newsletterApi: { subscribe: jest.fn() } }));

const withItems = (...items: any[]) => ({ cart: { items } });

describe('CartPage', () => {
  it('shows the empty state with a link back to the shop', () => {
    renderWithProviders(<CartPage />);
    expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /continue shopping/i })).toHaveAttribute('href', '/shop');
  });

  it('charges shipping under $100 and tells the shopper how much more for free shipping', () => {
    renderWithProviders(<CartPage />, { preloadedState: withItems({ ...product({ price: 40 }), quantity: 1 }) });
    expect(screen.getByText('$9.99')).toBeInTheDocument();
    expect(screen.getByText(/add \$60\.00 more for free shipping/i)).toBeInTheDocument();
  });

  it('ships free over $100', () => {
    renderWithProviders(<CartPage />, { preloadedState: withItems({ ...product({ price: 60 }), quantity: 2 }) });
    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  it('blocks checkout and offers to remove out-of-stock items', () => {
    const { store } = renderWithProviders(<CartPage />, {
      preloadedState: withItems({ ...product({ stock: 0 }), quantity: 1 }),
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/out of stock/i);
    fireEvent.click(screen.getByRole('button', { name: /remove out-of-stock items/i }));
    expect(store.getState().cart.items).toHaveLength(0);
  });
});
