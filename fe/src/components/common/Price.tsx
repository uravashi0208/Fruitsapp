import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../../utils/currency';

export { formatMoney };

export const Price: React.FC<{ price: number; original?: number; className?: string }> = ({ price, original, className = '' }) => {
  useTranslation(); // re-render when the language (and so the currency) changes
  return (
    <span className={`d-inline-flex align-items-baseline gap-2 ${className}`}>
      {original ? <del className="text-secondary small">{formatMoney(original)}</del> : null}
      <span className="vf-price">{formatMoney(price)}</span>
    </span>
  );
};
