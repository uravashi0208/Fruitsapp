import React from 'react';
import { Link } from 'react-router-dom';

type Variant = 'primary' | 'warning' | 'outline-primary' | 'glass' | 'light' | 'dark' | 'danger' | 'link';

interface Props extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: Variant;
  size?: 'sm' | 'lg';
  to?: string;            // internal route  -> <Link>
  href?: string;          // external link   -> <a>
  loading?: boolean;
  icon?: React.ReactNode;
  pill?: boolean;
  block?: boolean;
  children?: React.ReactNode;
}

/** One button for the whole app. Variants map to Bootstrap `btn-*` classes. */
export const Button: React.FC<Props> = ({
  variant = 'primary', size, to, href, loading, icon, pill, block,
  className = '', children, disabled, ...rest
}) => {
  const cls = [
    'btn', `btn-${variant}`, size && `btn-${size}`, pill && 'rounded-pill', block && 'w-100',
    'd-inline-flex align-items-center justify-content-center gap-2', className,
  ].filter(Boolean).join(' ');

  const content = (
    <>
      {loading ? <span className="spinner-border spinner-border-sm" /> : icon}
      {children}
    </>
  );

  if (to)   return <Link to={to} className={cls}>{content}</Link>;
  if (href) return <a href={href} className={cls} target="_blank" rel="noopener noreferrer">{content}</a>;
  return <button className={cls} disabled={disabled || loading} {...rest}>{content}</button>;
};
