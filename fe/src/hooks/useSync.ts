/**
 * Keeps client state honest with the server:
 *  • useCartRevalidation — saved cart lines are refreshed against the live catalogue once per visit
 *  • useWishlistSync     — on login the guest wishlist is merged into the account wishlist
 */
import { useTranslation } from 'react-i18next';
import { useContext, useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { syncCartWithCatalog } from '../store/cartSlice';
import { setWishlist } from '../store/wishlistSlice';
import { productsApi, wishlistApi, ApiProduct } from '../api/storefront';
import { AuthContext } from './useAuth';
import { Product } from '../types';

export const apiToProduct = (p: ApiProduct): Product => ({
  id: p.id as any, name: p.name, category: p.category as any, price: p.price, originalPrice: p.originalPrice,
  discount: p.discount, image: p.image, description: p.description, stock: p.stock, badge: p.badge,
  isNew: p.isNew, rating: p.rating, reviews: p.reviews, status: p.status as any,
});

export const useCartRevalidation = () => {
  const dispatch = useAppDispatch();
  const hasItems = useAppSelector((s) => s.cart.items.length > 0);
  const { i18n } = useTranslation();
  const done = useRef('');   // language the cart was last reconciled in
  useEffect(() => {
    if (!hasItems || done.current === i18n.language) return;
    done.current = i18n.language;
    productsApi.list({ limit: 200 })
      .then((res) => dispatch(syncCartWithCatalog(res.data.map(apiToProduct))))
      .catch(() => { /* offline / API down: keep the saved cart as is */ });
  }, [hasItems, dispatch, i18n.language]);
};

export const useWishlistSync = () => {
  const dispatch = useAppDispatch();
  const { user } = useContext(AuthContext);
  const local = useAppSelector((s) => s.wishlist.items);
  const localRef = useRef(local);
  localRef.current = local;
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    const uid = user?.uid ?? null;
    if (!uid) { syncedFor.current = null; return; }
    if (syncedFor.current === uid) return;
    syncedFor.current = uid;

    (async () => {
      try {
        const [server, catalog] = await Promise.all([wishlistApi.get(), productsApi.list({ limit: 200 })]);
        const products = new Map(catalog.data.map((p) => [String(p.id), apiToProduct(p)]));
        const serverIds = new Set(server.data.map((e) => String(e.productId)));

        // guest items the account doesn't have yet → push to the server
        const toPush = localRef.current.filter((p) => !serverIds.has(String(p.id)));
        await Promise.allSettled(toPush.map((p) => wishlistApi.add(p.id)));

        const fromServer: Product[] = server.data.map((e) =>
          products.get(String(e.productId)) ?? ({ id: e.productId as any, name: e.name, price: e.price, image: e.thumbnail, category: 'fruits', rating: 0, reviews: 0, description: '' } as Product));
        const merged = [...fromServer, ...toPush];
        dispatch(setWishlist(merged));
      } catch { /* keep the local wishlist */ }
    })();
  }, [user, dispatch]);
};
