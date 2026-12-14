import React from 'react';
import { Link } from 'react-router-dom';

interface Props {
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'soft' | 'brand' | 'amber';
  active?: boolean;
  to?: string;
  href?: string;
  onClick?: () => void;
  label?: string;
  className?: string;
}

/** Round icon holder: feature icons, social links, card actions. */
export const IconBox: React.FC<Props> = ({ children, size = 'md', tone = 'soft', active, to, href, onClick, label, className = '' }) => {
  const cls = `vf-icon-box ${size === 'md' ? '' : size} ${tone === 'soft' ? '' : tone} ${active ? 'is-active' : ''} border-0 ${className}`;
  if (to) return <Link to={to} className={cls} aria-label={label}>{children}</Link>;
  if (href) return <a href={href} className={cls} aria-label={label} target="_blank" rel="noopener noreferrer">{children}</a>;
  if (onClick) return <button type="button" className={cls} onClick={onClick} aria-label={label} title={label}>{children}</button>;
  return <span className={cls}>{children}</span>;
};
