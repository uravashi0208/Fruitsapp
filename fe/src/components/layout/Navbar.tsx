import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ShoppingBag, User, LogOut, Menu, X, Package } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import { closeMobileMenu, toggleMobileMenu } from '../../store/uiSlice';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { Button } from '../common';
import { Magnetic } from '../motion/Magnetic';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from './LanguageSwitcher';
const AuthModal = React.lazy(() => import('../ui/AuthModal'));


const LINKS = [
  { to: '/', key: 'home', end: true },
  { to: '/shop', key: 'shop' },
  { to: '/about', key: 'about' },
  { to: '/blog', key: 'journal' },
  { to: '/contact', key: 'contact' },
];
const initials = (name?: string) => (name || 'U').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const lastY = useRef(0);
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.ui.mobileMenuOpen);
  const { t } = useTranslation();
  const { totalItems } = useCart();
  const { pathname } = useLocation();
  const { siteName = 'Vegefoods' } = useSiteSettings();
  const { user, isLoggedIn, logout, authModalOpen, authModalMode, openAuthModal, closeAuthModal, login } = useAuth();

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > lastY.current && y > 480);        // slide away when reading down, return on scroll up
      lastY.current = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { document.body.classList.toggle('vf-nav-hidden', hidden && !open); return () => document.body.classList.remove('vf-nav-hidden'); }, [hidden, open]);
  useEffect(() => { dispatch(closeMobileMenu()); setUserOpen(false); }, [pathname, dispatch]);
  useEffect(() => { document.documentElement.style.overflow = open ? 'hidden' : ''; return () => { document.documentElement.style.overflow = ''; }; }, [open]);

  return (
    <header>
      <nav className={`vf-nav ${scrolled ? 'is-scrolled' : ''} ${hidden && !open ? 'is-hidden' : ''}`} aria-label={t('nav.main')}>
        <div className="container d-flex align-items-center justify-content-between gap-3">
          <Link to="/" className="navbar-brand" data-cursor="Home">{siteName}<span className="dot">.</span></Link>

          <ul className="vf-links d-none d-lg-flex">
            {LINKS.map((l) => <li key={l.to}><NavLink to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>{t(`nav.${l.key}`)}</NavLink></li>)}
          </ul>

          <div className="d-flex align-items-center gap-2">
            <LanguageSwitcher className="d-none d-sm-inline-flex" />
            {isLoggedIn ? (
              <div className="dropdown position-relative">
                <button className="vf-icon-box sm vf-glass fw-bold small" onClick={() => setUserOpen((v) => !v)} aria-label={t('nav.accountMenu', { initials: initials(user?.name) })}>{initials(user?.name)}</button>
                <ul className={`dropdown-menu dropdown-menu-end mt-2 ${userOpen ? 'show' : ''}`}>
                  <li className="px-3 py-2 small opacity-75">{user?.name}</li>
                  <li><Link className="dropdown-item" to="/account"><User size={14} className="me-2" />{t('nav.account')}</Link></li>
                  <li><Link className="dropdown-item" to="/my-orders"><Package size={14} className="me-2" />{t('nav.orders')}</Link></li>
                  <li><hr className="dropdown-divider" /></li>
                  <li><button className="dropdown-item text-danger" onClick={() => { logout(); setUserOpen(false); }}><LogOut size={14} className="me-2" />{t('nav.logout')}</button></li>
                </ul>
              </div>
            ) : (
              <Button size="sm" variant="glass" pill icon={<User size={14} />} className="d-none d-sm-inline-flex" onClick={() => openAuthModal('login')}>{t('nav.login')}</Button>
            )}
            <Magnetic><Link to="/cart" className="vf-cart-btn" aria-label={t('nav.cart', { count: totalItems })} data-cursor="Cart"><ShoppingBag size={16} /><span>{totalItems}</span></Link></Magnetic>
            <button className="vf-burger d-lg-none" onClick={() => dispatch(toggleMobileMenu())} aria-label={t('nav.toggleMenu')} aria-expanded={open}>{open ? <X size={18} /> : <Menu size={18} />}</button>
          </div>
        </div>
      </nav>

      <div className={`vf-menu d-lg-none ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <div>
          {LINKS.map((l, i) => (
            <NavLink key={l.to} to={l.to} end={l.end} style={{ '--i': i } as React.CSSProperties} className={({ isActive }) => `vf-menu-link ${isActive ? 'active' : ''}`}>{t(`nav.${l.key}`)}</NavLink>
          ))}
        </div>
        <div className="d-flex justify-content-between align-items-end text-white">
          <div className="d-flex flex-column gap-2"><LanguageSwitcher className="text-white" /><div className="vf-mono opacity-75">{t('nav.tagline')}</div></div>
          {!isLoggedIn && <Button variant="primary" pill onClick={() => { dispatch(closeMobileMenu()); openAuthModal('login'); }}>{t('nav.login')}</Button>}
        </div>
      </div>

      {authModalOpen && <React.Suspense fallback={null}><AuthModal isOpen={authModalOpen} initialMode={authModalMode} onClose={closeAuthModal} onSuccess={login} /></React.Suspense>}
    </header>
  );
};
