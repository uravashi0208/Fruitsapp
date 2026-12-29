import { ADMIN_PATH } from './config/adminPath';
import React, { lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
import { ThemeProvider } from './context/ThemeContext';
import { GlobalStyles } from './styles/GlobalStyles';
import { AppShell } from './components/layout/AppShell';
import ScrollToTop from './components/ScrollToTop';
import { AdminRouter } from './admin/AdminRouter';

// Every page is lazy-loaded; AppShell supplies the <Suspense> fallback.
const page = <T extends React.ComponentType<any>>(load: () => Promise<{ default: T }>) => lazy(load);

const HomePage          = page(() => import('./pages/HomePage'));
const ShopPage          = page(() => import('./pages/ShopPage'));
const CartPage          = page(() => import('./pages/CartPage'));
const CheckoutPage      = page(() => import('./pages/CheckoutPage'));
const ProductDetailPage = page(() => import('./pages/ProductDetailPage'));
const BlogDetailPage    = page(() => import('./pages/BlogDetailPage'));
const FaqPage           = page(() => import('./pages/FaqPage'));
const AccountPage       = page(() => import('./pages/AccountPage'));
const MyOrdersPage      = page(() => import('./pages/MyOrdersPage'));
const ShippingPage      = page(() => import('./pages/ShippingPage'));
const TrackingPage      = page(() => import('./pages/TrackingPage'));
const ReturnsPage       = page(() => import('./pages/ReturnsPage'));
const TermsPage         = page(() => import('./pages/TermsPage'));
const PrivacyPage       = page(() => import('./pages/PrivacyPage'));
const WishlistPage      = page(() => import('./pages/WishlistPage'));
const AboutPage         = page(() => import('./pages/AboutPage'));
const BlogPage          = page(() => import('./pages/BlogPage'));
const ContactPage       = page(() => import('./pages/ContactPage'));

/** One table = every storefront route. Add a page here and nowhere else. */
const STORE_ROUTES: [string, React.ComponentType][] = [
  ['/', HomePage], ['/shop', ShopPage], ['/cart', CartPage], ['/checkout', CheckoutPage],
  ['/wishlist', WishlistPage], ['/about', AboutPage], ['/blog', BlogPage], ['/blog/:id', BlogDetailPage],
  ['/contact', ContactPage], ['/faq', FaqPage], ['/product/:id', ProductDetailPage],
  ['/shipping', ShippingPage], ['/returns', ReturnsPage], ['/terms', TermsPage], ['/privacy', PrivacyPage],
  ['/tracking', TrackingPage], ['/tracking/:code', TrackingPage],
  ['/account', AccountPage], ['/my-orders', MyOrdersPage], ['*', HomePage],
];

const App: React.FC = () => (
  <Provider store={store}>
    <ThemeProvider>
      <GlobalStyles />
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path={`${ADMIN_PATH}/*`} element={<AdminRouter />} />
          <Route path="/*" element={
            <AppShell>
              <Routes>{STORE_ROUTES.map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}</Routes>
            </AppShell>
          } />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  </Provider>
);

export default App;
