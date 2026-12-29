import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Heart, Ban } from 'lucide-react';
import { Product } from '../../types';
import { useCart, useWishlist } from '../../hooks/useCart';
import { useSpotlight } from '../../hooks/useSpotlight';
import { isInStock } from '../../store/cartSlice';
import { formatMoney } from '../common';
import { resolveImage } from '../../utils/image';
import { useTranslation } from 'react-i18next';

const LOW_STOCK_QTY = 5;

export const ProductCard: React.FC<{ product: Product; wide?: boolean }> = ({ product, wide }) => {
  const { t } = useTranslation();
  const { addItem } = useCart();
  const { toggle, isWishlisted } = useWishlist();
  const spot = useSpotlight(5);

  const inStock = isInStock(product);
  const lowStock = inStock && (product.stock ?? Infinity) <= LOW_STOCK_QTY;
  const wishlisted = isWishlisted(product.id);
  const tag = !inStock ? null : lowStock ? t('card.onlyLeft', { count: product.stock }) : product.badge || (product.isNew ? t('card.new') : null);

  return (
    <article className="vf-pcard" {...spot}>
      <div className="vf-pcard-media">
        <Link to={`/product/${product.id}`} aria-label={product.name} data-cursor="View"><img src={resolveImage(product.image)} alt={product.name} loading="lazy" /></Link>
        {tag && <span className={`badge vf-ribbon ${lowStock ? 'text-bg-danger' : 'text-bg-warning'}`}>{tag}</span>}
        <button type="button" className={`vf-icon-box sm vf-wish ${wishlisted ? 'is-active' : ''}`} aria-label={wishlisted ? t('card.removeWish') : t('card.addWish')} onClick={() => toggle(product)}>
          <Heart size={15} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
        {!inStock && <div className="vf-stock-overlay"><span className="badge text-bg-danger px-3 py-2">{t('common.outOfStock')}</span></div>}
      </div>
      <div className="vf-pcard-body">
        <div className="min-w-0">
          <span className="vf-mono">{t(`shop.cat.${String(product.category).charAt(0).toUpperCase()}${String(product.category).slice(1)}`, { defaultValue: String(product.category) })}</span>
          <h3 className="vf-clamp-2"><Link to={`/product/${product.id}`} className="text-reset text-decoration-none">{product.name}</Link></h3>
          <div className="d-flex align-items-baseline gap-2 mt-2">
            <span className="vf-price">{formatMoney(product.price)}</span>
            {product.originalPrice ? <del>{formatMoney(product.originalPrice)}</del> : null}
          </div>
        </div>
        <button type="button" className="vf-add" disabled={!inStock} onClick={() => addItem(product)} aria-label={inStock ? t('card.addNamed', { name: product.name }) : t('card.unavailable')}>
          {inStock ? <Plus size={20} /> : <Ban size={18} />}
        </button>
      </div>
    </article>
  );
};
