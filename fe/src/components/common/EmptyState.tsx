import React from 'react';
import { Button } from './Button';

interface Props { icon?: React.ReactNode; title: string; text?: string; actionLabel?: string; actionTo?: string }

export const EmptyState: React.FC<Props> = ({ icon, title, text, actionLabel, actionTo }) => (
  <div className="text-center py-5 vf-narrow">
    {icon && <div className="vf-icon-box lg mb-3">{icon}</div>}
    <h4>{title}</h4>
    {text && <p className="text-secondary">{text}</p>}
    {actionLabel && actionTo && <Button to={actionTo}>{actionLabel}</Button>}
  </div>
);
