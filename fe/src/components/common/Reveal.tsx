import React from 'react';
import { useInView } from '../../hooks/useInView';

interface Props { delay?: number; className?: string; threshold?: number; children: React.ReactNode }

/** Scroll-reveal wrapper — replaces every `$visible/$delay` styled-component copy. */
export const Reveal: React.FC<Props> = ({ delay = 0, className = '', threshold = 0.12, children }) => {
  const { ref, visible } = useInView(threshold);
  return (
    <div ref={ref} className={`vf-reveal ${visible ? 'is-in' : ''} ${className}`}
         style={{ '--vf-delay': `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  );
};
