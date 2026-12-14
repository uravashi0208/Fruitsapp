import React from 'react';
import { useReveal } from '../../hooks/useReveal';

interface Props {
  children: string;                 // use *word* to mark accent words:  "Taste the *freshest* harvest"
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div' | 'span';
  className?: string;
  delay?: number;                   // ms
  style?: React.CSSProperties;
}

/** Headline that rises word-by-word out of a mask when it scrolls into view. Accessible: full text in aria-label. */
export const SplitText: React.FC<Props> = ({ children, as: Tag = 'h2', className = '', delay = 0, style }) => {
  const { ref, seen } = useReveal<HTMLElement>(0.25);
  const text = typeof children === 'string' ? children : '';
  const words = text.split(/\s+/).filter(Boolean);
  const plain = text.replace(/\*/g, '');
  const T = Tag as any;
  return (
    <T ref={ref} className={`vf-split ${seen ? 'is-in' : ''} ${className}`} aria-label={plain} style={{ '--vf-delay': `${delay}ms`, ...style } as React.CSSProperties}>
      {words.map((w, i) => {
        const accent = w.startsWith('*') || w.endsWith('*');
        const clean = w.replace(/\*/g, '');
        return (
          <React.Fragment key={i}>
            <span className="vf-w" aria-hidden="true"><span className="vf-wi" style={{ '--i': i } as React.CSSProperties}>{accent ? <em>{clean}</em> : clean}</span></span>{' '}
          </React.Fragment>
        );
      })}
    </T>
  );
};
