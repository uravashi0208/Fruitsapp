import React, { Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { ToastManager } from '../sections/Toast';
import { PageLoader } from '../common';
import { AuthContext, useAuthState } from '../../hooks/useAuth';
import { useCartRevalidation, useWishlistSync } from '../../hooks/useSync';

// Cosmetic extras are loaded after the page is interactive so they never compete with first paint.
const SmoothScroll = React.lazy(() => import('../motion/SmoothScroll').then((m) => ({ default: m.SmoothScroll })));
const Cursor = React.lazy(() => import('../motion/Cursor').then((m) => ({ default: m.Cursor })));
const AfterIdle: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    const ric = (window as any).requestIdleCallback as undefined | ((cb: () => void, o?: { timeout: number }) => number);
    const id = ric ? ric(() => setReady(true), { timeout: 2500 }) : window.setTimeout(() => setReady(true), 1500);
    return () => { if (!ric) window.clearTimeout(id); };
  }, []);
  return ready ? <Suspense fallback={null}>{children}</Suspense> : null;
};


/** Renders nothing; lives inside AuthContext so it can see who is logged in. */
const StateSync: React.FC = () => { useCartRevalidation(); useWishlistSync(); return null; };

/** Storefront chrome: smooth scroll + cursor + navbar + animated page + footer + toasts. */
export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useAuthState();
  const { pathname } = useLocation();
  return (
    <AuthContext.Provider value={auth}>
      <StateSync />
      <div className="vf-store d-flex flex-column min-vh-100">
        <AfterIdle><SmoothScroll /><Cursor /></AfterIdle>
        <Navbar />
        <main className="flex-grow-1"><Suspense fallback={<PageLoader />}><div key={pathname} className="vf-page">{children}</div></Suspense></main>
        <Footer />
        <ToastManager />
      </div>
    </AuthContext.Provider>
  );
};
