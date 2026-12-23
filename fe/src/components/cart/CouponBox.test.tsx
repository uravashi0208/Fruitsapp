import { screen, fireEvent, waitFor } from '@testing-library/react';
import { CouponBox } from './CouponBox';
import { couponsApi } from '../../api/storefront';
import { renderWithProviders } from '../../test-utils';

jest.mock('../../api/storefront', () => ({ couponsApi: { apply: jest.fn() } }));
const apply = couponsApi.apply as jest.Mock;

beforeEach(() => apply.mockReset());

describe('CouponBox', () => {
  it('applies a valid code and reports the result upward', async () => {
    const result = { code: 'SAVE10', discount: 5 };
    apply.mockResolvedValue({ data: result });
    const onChange = jest.fn();
    renderWithProviders(<CouponBox subtotal={50} applied={null} onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText(/coupon code/i), { target: { value: 'save10' } });
    fireEvent.click(screen.getByRole('button', { name: /apply/i }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(result));
    expect(apply).toHaveBeenCalledWith('SAVE10', 50);
  });

  it('clears the coupon when the API rejects the code', async () => {
    apply.mockRejectedValue(new Error('Invalid coupon'));
    const onChange = jest.fn();
    renderWithProviders(<CouponBox subtotal={50} applied={null} onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText(/coupon code/i), { target: { value: 'nope' } });
    fireEvent.click(screen.getByRole('button', { name: /apply/i }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(null));
  });

  it('does not call the API for an empty code', () => {
    renderWithProviders(<CouponBox subtotal={50} applied={null} onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /apply/i }));
    expect(apply).not.toHaveBeenCalled();
  });

  it('shows the applied chip and lets the user remove it', () => {
    const onChange = jest.fn();
    renderWithProviders(<CouponBox subtotal={50} applied={{ code: 'SAVE10', discount: 5 } as any} onChange={onChange} />);
    expect(screen.getByText(/SAVE10/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /remove coupon/i }));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
