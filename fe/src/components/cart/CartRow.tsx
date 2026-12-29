import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { CartItem } from '../../types';
import { isInStock } from '../../store/cartSlice';
import { QuantityStepper, formatMoney } from '../common';
import { resolveImage } from '../../utils/image';
import { useTranslation } from 'react-i18next';

interface Props { item: CartItem; onQty: (id: number, qty: number) => void; onRemove: (id: number) => void }

export const CartRow: React.FC<Props> = ({ item, onQty, onRemove }) => {
  const { t } = useTranslation();
  const inStock = isInStock(item as any);
  const max = item.stock;
  const low = inStock && max !== undefined && max <= 5;

  return (
    <div className={`card p-3 ${inStock ? '' : 'border-danger opacity-75'}`}>
      <div className="row g-3 align-items-center">
        <div className="col-12 col-md-5 d-flex align-items-center gap-3">
          <img src={resolveImage(item.image)} alt={item.name} width={72} height={72} className="vf-rounded" style={{ objectFit: 'cover', filter: inStock ? 'none' : 'grayscale(.6)' }} />
          <div>
            <h2 className="h6 mb-0">{item.name}</h2>
            <small className="text-secondary text-capitalize">{t(`shop.cat.${String(item.category).charAt(0).toUpperCase()}${String(item.category).slice(1)}`, { defaultValue: String(item.category) })}</small>
            {!inStock && <span className="badge text-bg-danger d-flex align-items-center gap-1 mt-1"><AlertTriangle size={10} />{t('common.outOfStock')}</span>}
            {low && <small className="d-flex align-items-center gap-1 text-warning"><AlertTriangle size={11} />{t('card.onlyLeft', { count: max })}</small>}
          </div>
        </div>
        <div className="col-4 col-md-2 text-md-center">{formatMoney(item.price)}</div>
        <div className="col-4 col-md-3 d-flex justify-content-md-center">
          <QuantityStepper size="sm" value={item.quantity} max={inStock ? max ?? 99 : item.quantity} onChange={(n) => onQty(item.id, n)} />
        </div>
        <div className="col-4 col-md-2 d-flex justify-content-between align-items-center">
          <b className="vf-price">{formatMoney(item.price * item.quantity)}</b>
          <button className="btn btn-sm text-danger" aria-label={t('cartRow.remove')} onClick={() => onRemove(item.id)}><Trash2 size={15} /></button>
        </div>
      </div>
    </div>
  );
};
