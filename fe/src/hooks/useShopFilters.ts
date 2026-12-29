import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toUsd } from '../utils/currency';
import { useSearchParams } from 'react-router-dom';
import { useProducts } from './useApi';

export const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Juice', 'Dried'];
export const SORT_OPTIONS = ['Default', 'Price: Low to High', 'Price: High to Low', 'Highest Rated'];
const PAGE_SIZE = 10;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** All shop-page state + filtering in one hook, so the page file is pure layout. */
export const useShopFilters = (initialCategory?: string | null) => {
  // Filters live in the URL (?category=fruits&q=apple&min=2&max=9&sort=3&stock=1) so a filtered
  // view can be bookmarked, shared, and survives refresh / the back button.
  const [params, setParams] = useSearchParams();
  const startCat = CATEGORIES.find((c) => c.toLowerCase() === (initialCategory ?? params.get('category'))?.toLowerCase()) ?? 'All';
  const sortFromUrl = SORT_OPTIONS[Number(params.get('sort'))] ?? 'Default';
  const num = (v: string | null) => (v !== null && v !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0 ? v : '');
  const [category, setCat] = useState(startCat);
  const [sort, setSortState] = useState(sortFromUrl);
  const [search, setSearchState] = useState(params.get('q') ?? '');
  const [minPrice, setMin] = useState(num(params.get('min')));
  const [maxPrice, setMax] = useState(num(params.get('max')));
  const [inStockOnly, setStock] = useState(params.get('stock') === '1');
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    const next = new URLSearchParams();
    if (category !== 'All') next.set('category', category.toLowerCase());
    if (search.trim()) next.set('q', search.trim());
    if (minPrice) next.set('min', minPrice);
    if (maxPrice) next.set('max', maxPrice);
    if (sort !== 'Default') next.set('sort', String(SORT_OPTIONS.indexOf(sort)));
    if (inStockOnly) next.set('stock', '1');
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, search, minPrice, maxPrice, sort, inStockOnly]);

  const lang = useTranslation().i18n.language;
  const { data: all } = useProducts({ limit: 200 });                                   // sidebar counts
  const { data: byCat, loading } = useProducts({ category: category === 'All' ? undefined : category.toLowerCase(), limit: 200 });

  const counts = useMemo(() => {
    const m: Record<string, number> = { All: (all ?? []).length };
    (all ?? []).forEach((p) => { const k = cap(p.category); m[k] = (m[k] ?? 0) + 1; });
    return m;
  }, [all]);

  const filtered = useMemo(() => {
    let list = [...(byCat ?? [])];
    if (search.trim()) list = list.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    if (inStockOnly) list = list.filter((p) => !(typeof p.stock === 'number' && p.stock <= 0));
    if (minPrice) list = list.filter((p) => p.price >= toUsd(parseFloat(minPrice), lang));
    if (maxPrice) list = list.filter((p) => p.price <= toUsd(parseFloat(maxPrice), lang));
    if (sort === 'Price: Low to High') list.sort((a, b) => a.price - b.price);
    if (sort === 'Price: High to Low') list.sort((a, b) => b.price - a.price);
    if (sort === 'Highest Rated') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return list;
  }, [byCat, search, minPrice, maxPrice, sort, inStockOnly, lang]);

  // every filter change resets pagination
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setVisible(PAGE_SIZE); };

  return {
    category, sort, search, minPrice, maxPrice, inStockOnly, visible, counts, loading,
    setCategory: reset(setCat), setSort: reset(setSortState), setSearch: reset(setSearchState),
    setInStockOnly: reset(setStock),
    setMinPrice: reset(setMin), setMaxPrice: reset(setMax),
    clearPrice: () => { setMin(''); setMax(''); setVisible(PAGE_SIZE); },
    resetAll: () => { setCat('All'); setSearchState(''); setMin(''); setMax(''); setStock(false); setSortState('Default'); setVisible(PAGE_SIZE); },
    loadMore: () => setVisible((v) => v + PAGE_SIZE),
    products: filtered.slice(0, visible),
    total: filtered.length,
    hasMore: visible < filtered.length,
  };
};
