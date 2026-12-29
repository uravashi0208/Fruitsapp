import React from 'react';

/** "Fresh *harvest* box" → Fresh <em>harvest</em> box  (same *…* convention the headings use). */
export const emphasis = (text: string): React.ReactNode[] =>
  text.split('*').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <React.Fragment key={i}>{part}</React.Fragment>));
