import React, { useEffect } from 'react';

interface Props { open: boolean; onClose: () => void; title?: string; size?: 'sm' | 'lg' | 'xl'; children: React.ReactNode; footer?: React.ReactNode }

/** Controlled Bootstrap-styled modal (no bootstrap JS needed). Esc + backdrop click close it. */
export const Modal: React.FC<Props> = ({ open, onClose, title, size, children, footer }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <>
      <div className="vf-modal-backdrop" onClick={onClose} />
      <div className="modal d-block" role="dialog" aria-modal="true" onClick={onClose}>
        <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${size ? `modal-${size}` : ''}`} onClick={(e) => e.stopPropagation()}>
          <div className="modal-content vf-shadow-lg">
            <div className="modal-header border-0 pb-0">
              {title && <h5 className="modal-title">{title}</h5>}
              <button type="button" className="btn-close ms-auto" onClick={onClose} aria-label="Close"></button>
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer border-0">{footer}</div>}
          </div>
        </div>
      </div>
    </>
  );
};
