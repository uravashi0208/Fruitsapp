import React from 'react';

export const formatMoney = (n: number) => `$${Number(n).toFixed(2)}`;

export const Price: React.FC<{ price: number; original?: number; className?: string }> = ({ price, original, className = '' }) => (
  <span className={`d-inline-flex align-items-baseline gap-2 ${className}`}>
    {original ? <del className="text-secondary small">{formatMoney(original)}</del> : null}
    <span className="vf-price">{formatMoney(price)}</span>
  </span>
);
