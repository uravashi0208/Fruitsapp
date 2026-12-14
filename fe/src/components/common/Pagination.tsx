import React from 'react';

interface Props { page: number; totalPages: number; onChange: (p: number) => void; className?: string }

/** 1 … 4 5 6 … 20  — returns page numbers with '…' gaps. */
export const pageNumbers = (page: number, total: number): (number | '…')[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  if (page > 3) out.push('…');
  for (let i = Math.max(2, page - 1); i <= Math.min(total - 1, page + 1); i++) out.push(i);
  if (page < total - 2) out.push('…');
  out.push(total);
  return out;
};

export const Pagination: React.FC<Props> = ({ page, totalPages, onChange, className = 'mt-5' }) => {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className={className}>
      <ul className="pagination justify-content-center flex-wrap gap-1 mb-0">
        <li className={`page-item ${page === 1 ? 'disabled' : ''}`}><button className="page-link rounded" onClick={() => onChange(page - 1)}>← Prev</button></li>
        {pageNumbers(page, totalPages).map((p, i) => p === '…'
          ? <li key={`e${i}`} className="page-item disabled"><span className="page-link border-0 bg-transparent">…</span></li>
          : <li key={p} className={`page-item ${p === page ? 'active' : ''}`}><button className="page-link rounded" onClick={() => onChange(p)}>{p}</button></li>)}
        <li className={`page-item ${page === totalPages ? 'disabled' : ''}`}><button className="page-link rounded" onClick={() => onChange(page + 1)}>Next →</button></li>
      </ul>
    </nav>
  );
};
