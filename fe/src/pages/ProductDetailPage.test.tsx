import { screen, fireEvent } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import ProductDetailPage from './ProductDetailPage';
import { renderWithProviders } from '../test-utils';

const apple = { id: 'red-apple', name: 'Red Apple', category: 'fruits', price: 3.2, originalPrice: 4, discount: 20, image: '/images/demo/red-apple.jpg', description: 'Crisp and sweet', stock: 3, sku: 'VF-1', rating: 4.8, reviews: 42, status: 'active' };
let mockCurrent: any = apple;

jest.mock('../hooks/useApi', () => ({
  useProduct: () => ({ data: mockCurrent, loading: false, error: null }),
  useProducts: () => ({ data: [], loading: false, error: null }),
}));
jest.mock('../api/storefront', () => ({ reviewsApi: { list: jest.fn().mockResolvedValue({ success: true, data: [], pagination: { total: 0 } }), submit: jest.fn() } }));
jest.mock('../components/sections/NewsletterSection', () => ({ NewsletterSection: () => null }));

const renderPage = () => renderWithProviders(<Routes><Route path="/product/:id" element={<ProductDetailPage />} /></Routes>, { route: '/product/red-apple' });

describe('ProductDetailPage', () => {
  beforeEach(() => { mockCurrent = apple; });

  it('renders price, discount, stock warning and an empty-reviews state', async () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 2, name: 'Red Apple' })).toBeInTheDocument();
    expect(screen.getByText('20% off')).toBeInTheDocument();
    expect(screen.getByText(/only 3 left/i, { selector: 'p' })).toBeInTheDocument();
    expect(await screen.findByText(/no reviews yet/i)).toBeInTheDocument();
  });

  it('adds the chosen quantity to the cart, and never more than the stock', () => {
    const { store } = renderPage();
    const inc = screen.getByRole('button', { name: /increase/i });
    fireEvent.click(inc); fireEvent.click(inc); fireEvent.click(inc); // capped at stock = 3
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    expect(store.getState().cart.items[0].quantity).toBe(3);
    expect(screen.getByRole('button', { name: /max quantity in cart/i })).toBeDisabled();
  });

  it('disables purchase for an out-of-stock product', () => {
    mockCurrent = { ...apple, stock: 0, status: 'out_of_stock' };
    renderPage();
    expect(screen.getByRole('button', { name: /out of stock/i })).toBeDisabled();
  });

  it('toggles the wishlist', () => {
    const { store } = renderPage();
    fireEvent.click(screen.getByRole('button', { name: /add to wishlist/i }));
    expect(store.getState().wishlist.items).toHaveLength(1);
    expect(screen.getByRole('button', { name: /remove from wishlist/i })).toHaveAttribute('aria-pressed', 'true');
  });
});
