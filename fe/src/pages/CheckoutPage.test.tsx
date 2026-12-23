import { screen, fireEvent, waitFor } from '@testing-library/react';
import CheckoutPage from './CheckoutPage';
import { ordersApi } from '../api/storefront';
import { renderWithProviders, product } from '../test-utils';

jest.mock('@stripe/stripe-js', () => ({ loadStripe: jest.fn(() => Promise.resolve(null)) }));
jest.mock('@stripe/react-stripe-js', () => ({ Elements: ({ children }: any) => <div>{children}</div>, PaymentElement: () => null, useStripe: () => null, useElements: () => null }));
jest.mock('@paypal/react-paypal-js', () => ({ PayPalScriptProvider: ({ children }: any) => <>{children}</>, PayPalButtons: () => null }));
jest.mock('../components/ui/GooglePayButton', () => ({ GooglePayButton: () => null }));
jest.mock('../components/sections/NewsletterSection', () => ({ NewsletterSection: () => null }));
jest.mock('../hooks/useAuth', () => ({ useAuth: () => ({ isLoggedIn: true, loading: false, openAuthModal: jest.fn() }) }));
jest.mock('../api/storefront', () => ({ ordersApi: { place: jest.fn() }, stripeApi: {}, paypalApi: {} }));

const cart = { cart: { items: [{ ...product({ price: 60 }), quantity: 2 }] } };
const fill = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('CheckoutPage', () => {
  beforeEach(() => (ordersApi.place as jest.Mock).mockReset());

  it('shows an empty state when the cart is empty', () => {
    renderWithProviders(<CheckoutPage />);
    expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
  });

  it('summarises the order with free shipping over $100', () => {
    renderWithProviders(<CheckoutPage />, { preloadedState: cart });
    expect(screen.getByText('Free')).toBeInTheDocument();
    expect(screen.getAllByText('$120.00').length).toBeGreaterThan(0);
  });

  it('blocks Cash on Delivery with inline errors until the shipping form is valid', () => {
    renderWithProviders(<CheckoutPage />, { preloadedState: cart });
    fireEvent.click(screen.getByLabelText(/cash on delivery/i));
    fireEvent.click(screen.getByRole('button', { name: /place order/i }));
    expect(screen.getByText(/enter your first name/i)).toBeInTheDocument();
    expect(screen.getByText(/valid e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/first name/i)).toHaveAttribute('aria-invalid', 'true');
    expect(ordersApi.place).not.toHaveBeenCalled();
  });

  it('places a COD order, clears the cart and shows the confirmation', async () => {
    (ordersApi.place as jest.Mock).mockResolvedValue({ success: true, data: { orderNumber: 'ORD-TEST-1' } });
    const { store } = renderWithProviders(<CheckoutPage />, { preloadedState: cart });
    fireEvent.click(screen.getByLabelText(/cash on delivery/i));
    fill(/first name/i, 'Jan'); fill(/last name/i, 'Kowalski'); fill(/e-mail/i, 'jan@example.com');
    fill(/^address/i, 'ul. Testowa 1'); fill(/^city/i, 'Warsaw');
    fireEvent.click(screen.getByRole('button', { name: /place order/i }));
    await waitFor(() => expect(screen.getByText(/thank you, jan/i)).toBeInTheDocument());
    expect(screen.getByText(/ORD-TEST-1/)).toBeInTheDocument();
    expect(store.getState().cart.items).toHaveLength(0);
    expect((ordersApi.place as jest.Mock).mock.calls[0][0].payment.method).toBe('cod');
  });
});
