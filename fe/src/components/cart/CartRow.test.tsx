import { render, screen, fireEvent } from '@testing-library/react';
import { CartRow } from './CartRow';
import { product } from '../../test-utils';

const item = (over = {}) => ({ ...product(over), quantity: 2 });

describe('CartRow', () => {
  it('shows the line total and wires remove / quantity callbacks', () => {
    const onRemove = jest.fn(); const onQty = jest.fn();
    render(<CartRow item={item()} onQty={onQty} onRemove={onRemove} />);
    expect(screen.getByText('$20.00')).toBeInTheDocument(); // 2 × $10
    fireEvent.click(screen.getByRole('button', { name: /remove item/i }));
    expect(onRemove).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByRole('button', { name: /increase/i }));
    expect(onQty).toHaveBeenCalledWith(1, 3);
  });

  it('flags out-of-stock rows', () => {
    render(<CartRow item={item({ stock: 0 })} onQty={() => {}} onRemove={() => {}} />);
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
  });

  it('warns when only a few are left', () => {
    render(<CartRow item={item({ stock: 3 })} onQty={() => {}} onRemove={() => {}} />);
    expect(screen.getByText(/only 3 left/i)).toBeInTheDocument();
  });
});
