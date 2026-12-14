import { useMemo, useState } from 'react';
import { useProducts } from './useApi';

export const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Juice', 'Dried'];
export const SORT_OPTIONS = ['Default', 'Price: Low to High', 'Price: High to Low', 'Highest Rated'];
const PAGE_SIZE = 10;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** All shop-page state + filtering in one hook, so the page file is pure layout. */
export const useShopFilters = (initialCategory?: string | null) => {
  const startCat = CATEGORIES.find((c) => c.toLowerCase() === initialCategory?.toLowerCase()) ?? 'All';
  const [category, setCat] = useState(startCat);
  const [sort, setSortState] = useState('Default');
  const [search, setSearchState] = useState('');
  const [minPrice, setMin] = useState('');
  const [maxPrice, setMax] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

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
    if (minPrice) list = list.filter((p) => p.price >= parseFloat(minPrice));
    if (maxPrice) list = list.filter((p) => p.price <= parseFloat(maxPrice));
    if (sort === 'Price: Low to High') list.sort((a, b) => a.price - b.price);
    if (sort === 'Price: High to Low') list.sort((a, b) => b.price - a.price);
    if (sort === 'Highest Rated') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return list;
  }, [byCat, search, minPrice, maxPrice, sort]);

  // every filter change resets pagination
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setVisible(PAGE_SIZE); };

  return {
    category, sort, search, minPrice, maxPrice, visible, counts, loading,
    setCategory: reset(setCat), setSort: reset(setSortState), setSearch: reset(setSearchState),
    setMinPrice: reset(setMin), setMaxPrice: reset(setMax),
    clearPrice: () => { setMin(''); setMax(''); setVisible(PAGE_SIZE); },
    resetAll: () => { setCat('All'); setSearchState(''); setMin(''); setMax(''); setVisible(PAGE_SIZE); },
    loadMore: () => setVisible((v) => v + PAGE_SIZE),
    products: filtered.slice(0, visible),
    total: filtered.length,
    hasMore: visible < filtered.length,
  };
};
