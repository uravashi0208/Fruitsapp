import React from 'react';

export const Skeleton: React.FC<{ w?: string; h?: string | number; className?: string; circle?: boolean }> = ({ w = '100%', h = 14, className = '', circle }) => (
  <div className={`vf-skeleton ${className}`} style={{ width: w, height: h, borderRadius: circle ? '50%' : undefined }} />
);

export const PageLoader: React.FC = () => (
  <div className="vf-min-vh-100 d-flex align-items-center justify-content-center"><div className="vf-spinner" /></div>
);
