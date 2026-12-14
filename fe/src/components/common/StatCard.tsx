import React from 'react';

interface Props { label: string; value: React.ReactNode; icon?: React.ReactNode; trend?: string; tone?: 'brand' | 'amber' | 'soft' }

/** KPI tile — used on the admin dashboard. */
export const StatCard: React.FC<Props> = ({ label, value, icon, trend, tone = 'soft' }) => (
  <div className="card vf-lift h-100"><div className="card-body d-flex align-items-center justify-content-between gap-3">
    <div>
      <div className="text-secondary small">{label}</div>
      <div className="fs-3 fw-bold">{value}</div>
      {trend && <small className="vf-accent">{trend}</small>}
    </div>
    {icon && <span className={`vf-icon-box lg ${tone === 'soft' ? '' : tone}`}>{icon}</span>}
  </div></div>
);
