import React, { Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { ToastManager } from '../sections/Toast';
import { PageLoader } from '../common';
import { SmoothScroll } from '../motion/SmoothScroll';
import { Cursor } from '../motion/Cursor';
import { AuthContext, useAuthState } from '../../hooks/useAuth';

/** Storefront chrome: smooth scroll + cursor + navbar + animated page + footer + toasts. */
export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useAuthState();
  const { pathname } = useLocation();
  return (
    <AuthContext.Provider value={auth}>
      <div className="vf-store d-flex flex-column min-vh-100">
        <SmoothScroll />
        <Cursor />
        <Navbar />
        <main className="flex-grow-1"><Suspense fallback={<PageLoader />}><div key={pathname} className="vf-page">{children}</div></Suspense></main>
        <Footer />
        <ToastManager />
      </div>
    </AuthContext.Provider>
  );
};
