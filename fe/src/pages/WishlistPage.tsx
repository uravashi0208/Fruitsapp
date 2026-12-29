import React from 'react';
import { ShoppingCart, Trash2, Heart } from 'lucide-react';
import { PageHero, Section, Button, EmptyState, Price, Reveal } from '../components/common';
import { useWishlist, useCart } from '../hooks/useCart';
import { resolveImage } from '../utils/image';
import { useTranslation } from 'react-i18next';

const WishlistPage: React.FC = () => {
  const { t } = useTranslation();
  const { items, toggle } = useWishlist();
  const { addItem } = useCart();

  return (
    <>
      <PageHero title={t('wishlist.title')} breadcrumbs={[{ label: t('wishlist.title') }]} />
      <Section>
        {items.length === 0 ? (
          <EmptyState icon={<Heart size={30} />} title={t('wishlist.empty')} text={t('wishlist.emptyText')} actionLabel={t('wishlist.browse')} actionTo="/shop" />
        ) : (
          <div className="row g-4">
            {items.map((item, i) => (
              <div key={item.id} className="col-6 col-md-4 col-lg-3">
                <Reveal delay={(i % 4) * 80} className="h-100">
                  <article className="card vf-lift h-100 overflow-hidden">
                    <div className="vf-zoom"><img src={resolveImage(item.image)} alt={item.name} className="w-100" style={{ height: 190, objectFit: 'cover' }} /></div>
                    <div className="card-body d-flex flex-column gap-2">
                      <h6 className="mb-0 vf-clamp-2">{item.name}</h6>
                      <Price price={item.price} />
                      <div className="d-flex gap-2 mt-auto">
                        <Button size="sm" className="flex-grow-1" icon={<ShoppingCart size={13} />} onClick={() => addItem(item)}>{t('wishlist.add')}</Button>
                        <Button size="sm" variant="outline-primary" aria-label={t('common.remove')} onClick={() => toggle(item)}><Trash2 size={13} /></Button>
                      </div>
                    </div>
                  </article>
                </Reveal>
              </div>
            ))}
          </div>
        )}
      </Section>
    </>
  );
};

export default WishlistPage;
