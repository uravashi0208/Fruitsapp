import React, { useState } from 'react';
import { Tag } from 'lucide-react';
import { couponsApi, CouponResult } from '../../api/storefront';
import { useAppDispatch } from '../../store';
import { showToast } from '../../store/uiSlice';
import { Button } from '../common';

interface Props { subtotal: number; applied: CouponResult | null; onChange: (r: CouponResult | null) => void }

/** Coupon input + applied-state chip. Reusable on cart and checkout. */
export const CouponBox: React.FC<Props> = ({ subtotal, applied, onChange }) => {
  const dispatch = useAppDispatch();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const apply = async () => {
    if (!code.trim()) return;
    setLoading(true);
    try {
      const res = await couponsApi.apply(code.trim(), subtotal);
      onChange(res.data);
      dispatch(showToast({ message: `Coupon applied! You save $${res.data.discount.toFixed(2)}`, type: 'success' }));
    } catch (e: any) {
      onChange(null);
      dispatch(showToast({ message: e.message || 'Invalid coupon code', type: 'error' }));
    } finally { setLoading(false); }
  };

  if (applied) {
    return (
      <div className="d-flex align-items-center gap-2 p-2 px-3 vf-rounded border border-primary bg-primary bg-opacity-10">
        <Tag size={14} className="vf-accent" />
        <span className="flex-grow-1 small fw-semibold vf-accent">{applied.code} — ${applied.discount.toFixed(2)} off</span>
        <button className="btn-close" aria-label="Remove coupon" onClick={() => { onChange(null); setCode(''); }}></button>
      </div>
    );
  }
  return (
    <div className="input-group">
      <input className="form-control text-uppercase fw-semibold" placeholder="Coupon code" value={code}
             onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && apply()} />
      <Button onClick={apply} loading={loading} disabled={!code.trim()}>Apply</Button>
    </div>
  );
};
