import { render, screen, fireEvent } from '@testing-library/react';
import { QuantityStepper } from './QuantityStepper';

describe('QuantityStepper', () => {
  it('increments and decrements through onChange', () => {
    const onChange = jest.fn();
    render(<QuantityStepper value={3} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /increase/i }));
    fireEvent.click(screen.getByRole('button', { name: /decrease/i }));
    expect(onChange).toHaveBeenNthCalledWith(1, 4);
    expect(onChange).toHaveBeenNthCalledWith(2, 2);
  });

  it('disables the buttons at the min and max bounds', () => {
    const { rerender } = render(<QuantityStepper value={1} min={1} max={5} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: /decrease/i })).toBeDisabled();
    rerender(<QuantityStepper value={5} min={1} max={5} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: /increase/i })).toBeDisabled();
  });
});
