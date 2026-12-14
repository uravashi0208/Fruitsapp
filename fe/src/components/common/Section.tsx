import React from 'react';

interface Props {
  as?: 'section' | 'div' | 'footer';
  className?: string;       // e.g. "vf-bg-surface", "vf-bg-cine"
  size?: 'md' | 'sm';
  fluid?: boolean;
  fx?: React.ReactNode;     // e.g. <Fx grain glow />
  children: React.ReactNode;
}

/** Page section = vertical rhythm + Bootstrap container. */
export const Section: React.FC<Props> = ({ as: Tag = 'section', className = '', size = 'md', fluid, fx, children }) => (
  <Tag className={`${size === 'sm' ? 'vf-section-sm' : 'vf-section'} ${className}`}>
    {fx}
    <div className={`position-relative ${fluid ? 'container-fluid' : 'container'}`}>{children}</div>
  </Tag>
);
