import React from 'react';
import { Reveal } from './Reveal';
import { SplitText } from '../motion/SplitText';

interface Props { eyebrow?: string; title: string; description?: string; center?: boolean; className?: string; action?: React.ReactNode }

/** Section intro. Put *asterisks* around a title word to turn it into the serif accent. */
export const SectionHeader: React.FC<Props> = ({ eyebrow, title, description, center = true, className = 'mb-5', action }) => (
  <div className={className}>
    <div className={`d-flex flex-wrap gap-4 align-items-end ${center ? 'justify-content-center text-center' : 'justify-content-between'}`}>
      <div className={center ? 'vf-narrow' : ''} style={center ? { maxWidth: 820 } : { maxWidth: 760 }}>
        {eyebrow && <Reveal><span className="vf-eyebrow">{eyebrow}</span></Reveal>}
        <SplitText as="h2" className="vf-title mb-3">{title}</SplitText>
        {description && <Reveal delay={200}><p className="vf-lead mb-0">{description}</p></Reveal>}
      </div>
      {action && <Reveal delay={300}>{action}</Reveal>}
    </div>
  </div>
);
