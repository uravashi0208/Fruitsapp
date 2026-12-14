import React, { useEffect } from 'react';
import { CheckCircle, XCircle, Info} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import { dismissToast } from '../../store/uiSlice';

const TONES = {
  success: { cls: 'text-bg-success', icon: <CheckCircle size={17} /> },
  error:   { cls: 'text-bg-danger',  icon: <XCircle size={17} /> },
  info:    { cls: 'text-bg-info',    icon: <Info size={17} /> },
};

export const ToastManager: React.FC = () => {
  const dispatch = useAppDispatch();
  const toasts = useAppSelector((s) => s.ui.toasts);

  useEffect(() => {
    if (!toasts.length) return;
    const id = toasts[toasts.length - 1].id;
    const t = setTimeout(() => dispatch(dismissToast(id)), 3000);
    return () => clearTimeout(t);
  }, [toasts, dispatch]);

  return (
    <aside className="vf-toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`vf-toast toast show align-items-center border-0 ${TONES[t.type].cls}`}>
          <div className="d-flex align-items-center gap-2 p-3">
            {TONES[t.type].icon}
            <span className="flex-grow-1 small">{t.message}</span>
            <button className="btn-close btn-close-white" onClick={() => dispatch(dismissToast(t.id))} aria-label="Dismiss"></button>
          </div>
        </div>
      ))}
    </aside>
  );
};
