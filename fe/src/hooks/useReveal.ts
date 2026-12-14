import { useEffect, useRef, useState } from 'react';

/** One-shot IntersectionObserver. Works for any element type (unlike a div-only ref). */
export const useReveal = <T extends HTMLElement = HTMLDivElement>(threshold = 0.18, rootMargin = '0px 0px -8% 0px') => {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (!('IntersectionObserver' in window)) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold, rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, threshold, rootMargin]);
  return { ref, seen };
};
