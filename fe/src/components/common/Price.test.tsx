import { render, screen } from '@testing-library/react';
import { Price, formatMoney } from './Price';

it('formats money with two decimals', () => {
  expect(formatMoney(4)).toBe('$4.00');
  expect(formatMoney(9.999)).toBe('$10.00');
});

it('shows the struck-through original price only when there is one', () => {
  const { container, rerender } = render(<Price price={8} original={10} />);
  expect(screen.getByText('$8.00')).toBeInTheDocument();
  expect(container.querySelector('del')).toHaveTextContent('$10.00');
  rerender(<Price price={8} />);
  expect(container.querySelector('del')).toBeNull();
});
