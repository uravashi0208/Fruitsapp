import React from 'react';
import { Star } from 'lucide-react';

export const Rating: React.FC<{ value: number; size?: number; count?: number }> = ({ value, size = 14, count }) => (
  <span className="d-inline-flex align-items-center gap-1" role="img" aria-label={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} size={size} className={n <= Math.round(value) ? 'vf-gold' : 'text-secondary opacity-25'} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />
    ))}
    {count !== undefined && <small className="text-secondary ms-1">({count})</small>}
  </span>
);
