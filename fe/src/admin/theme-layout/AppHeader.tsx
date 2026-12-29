import { ADMIN_PATH } from '../../config/adminPath';
import React, { useEffect, useRef } from 'react';
import { useSidebar } from '../context/SidebarContext';
import { useLocation } from 'react-router-dom';
import NotificationDropdown from './NotificationDropdown';
import UserDropdown from './UserDropdown';

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  [`${ADMIN_PATH}`]:          { title: 'Dashboard',    subtitle: 'Welcome back, Admin' },
  [`${ADMIN_PATH}/products`]: { title: 'Products',     subtitle: 'Manage your product catalog' },
  [`${ADMIN_PATH}/orders`]:   { title: 'Orders',       subtitle: 'View and manage customer orders' },
  [`${ADMIN_PATH}/users`]:    { title: 'Users',        subtitle: 'Manage user accounts and roles' },
  [`${ADMIN_PATH}/cards`]:    { title: 'Card Details', subtitle: 'Customer payment methods' },
  [`${ADMIN_PATH}/blogs`]:    { title: 'Blog',         subtitle: 'Create and manage blog content' },
  [`${ADMIN_PATH}/contacts`]: { title: 'Contacts',     subtitle: 'Customer inquiries and messages' },
  [`${ADMIN_PATH}/wishlist`]: { title: 'Wishlists',    subtitle: 'Products saved by users' },
  [`${ADMIN_PATH}/settings`]: { title: 'Project Settings', subtitle: 'Application configuration and preferences' },
};

const AppHeader: React.FC = () => {
  const { isMobileOpen, toggleSidebar, toggleMobileSidebar, isExpanded, isHovered } = useSidebar();
  const isDark = false as boolean;
  const location = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const meta = PAGE_TITLES[location.pathname] ?? { title: 'Admin', subtitle: '' };

  const sidebarWidth = isExpanded || isHovered ? '290px' : '90px';

  const handleToggle = () => {
    if (window.innerWidth >= 1024) {
      toggleSidebar();
    } else {
      toggleMobileSidebar();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: window.innerWidth >= 1024 ? sidebarWidth : 0,
        right: 0,
        height: 72,
        background: isDark ? '#14251f' : 'white',
        borderBottom: `1px solid ${isDark ? '#264238' : 'var(--color-gray-200)'}`,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '0 24px',
        zIndex: 40,
        transition: 'left 0.3s ease, background 0.2s ease, border-color 0.2s ease',
        boxShadow: 'var(--shadow-theme-xs)',
      }}
    >
      {/* Hamburger */}
      <button
        onClick={handleToggle}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 44,
          height: 44,
          border: `1px solid ${isDark ? '#264238' : 'var(--color-gray-200)'}`,
          borderRadius: 8,
          background: 'transparent',
          cursor: 'pointer',
          color: isDark ? '#a8ccbf' : 'var(--color-gray-500)',
          flexShrink: 0,
        }}
      >
        {isMobileOpen ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path fillRule="evenodd" clipRule="evenodd" d="M6.21967 7.28131C5.92678 6.98841 5.92678 6.51354 6.21967 6.22065C6.51256 5.92775 6.98744 5.92775 7.28033 6.22065L11.999 10.9393L16.7176 6.22078C17.0105 5.92789 17.4854 5.92788 17.7782 6.22078C18.0711 6.51367 18.0711 6.98855 17.7782 7.28144L13.0597 12L17.7782 16.7186C18.0711 17.0115 18.0711 17.4863 17.7782 17.7792C17.4854 18.0721 17.0105 18.0721 16.7176 17.7792L11.999 13.0607L7.28033 17.7794C6.98744 18.0722 6.51256 18.0722 6.21967 17.7794C5.92678 17.4865 5.92678 17.0116 6.21967 16.7187L10.9384 12L6.21967 7.28131Z" fill="currentColor"/>
          </svg>
        ) : (
          <svg width="16" height="12" viewBox="0 0 16 12" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path fillRule="evenodd" clipRule="evenodd" d="M0.583252 1C0.583252 0.585788 0.919038 0.25 1.33325 0.25H14.6666C15.0808 0.25 15.4166 0.585786 15.4166 1C15.4166 1.41421 15.0808 1.75 14.6666 1.75L1.33325 1.75C0.919038 1.75 0.583252 1.41422 0.583252 1ZM0.583252 11C0.583252 10.5858 0.919038 10.25 1.33325 10.25L14.6666 10.25C15.0808 10.25 15.4166 10.5858 15.4166 11C15.4166 11.4142 15.0808 11.75 14.6666 11.75L1.33325 11.75C0.919038 11.75 0.583252 11.4142 0.583252 11ZM1.33325 5.25C0.919038 5.25 0.583252 5.58579 0.583252 6C0.583252 6.41421 0.919038 6.75 1.33325 6.75L7.99992 6.75C8.41413 6.75 8.74992 6.41421 8.74992 6C8.74992 5.58579 8.41413 5.25 7.99992 5.25L1.33325 5.25Z" fill="currentColor"/>
          </svg>
        )}
      </button>

      {/* Page title */}
      <div style={{ marginRight: 'auto' }}>
        <h1 style={{ fontSize: 17, fontWeight: 700, color: isDark ? '#d8ebe4' : 'var(--color-gray-900)', lineHeight: 1.2, margin: 0, fontFamily: 'var(--font-outfit)' }}>
          {meta.title}
        </h1>
        {meta.subtitle && (
          <span style={{ fontSize: 12, color: isDark ? '#a3b5a9' : 'var(--color-gray-400)', fontFamily: 'var(--font-outfit)' }}>
            {meta.subtitle}
          </span>
        )}
      </div>

      {/* Search */}
      <div style={{ position: 'relative', display: 'none' }} className="admin-search-wrap">
        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-gray-400)', pointerEvents: 'none' }}>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path fillRule="evenodd" clipRule="evenodd" d="M3.04175 9.37363C3.04175 5.87693 5.87711 3.04199 9.37508 3.04199C12.8731 3.04199 15.7084 5.87693 15.7084 9.37363C15.7084 12.8703 12.8731 15.7053 9.37508 15.7053C5.87711 15.7053 3.04175 12.8703 3.04175 9.37363ZM9.37508 1.54199C5.04902 1.54199 1.54175 5.04817 1.54175 9.37363C1.54175 13.6991 5.04902 17.2053 9.37508 17.2053C11.2674 17.2053 13.003 16.5344 14.357 15.4176L17.177 18.238C17.4699 18.5309 17.9448 18.5309 18.2377 18.238C18.5306 17.9451 18.5306 17.4703 18.2377 17.1774L15.418 14.3573C16.5365 13.0033 17.2084 11.2669 17.2084 9.37363C17.2084 5.04817 13.7011 1.54199 9.37508 1.54199Z" fill="currentColor"/>
          </svg>
        </span>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search or type command..."
          style={{
            padding: '10px 40px 10px 36px',
            border: '1px solid var(--color-gray-200)',
            borderRadius: 8,
            fontSize: 13,
            width: 260,
            outline: 'none',
            background: 'transparent',
            fontFamily: 'var(--font-outfit)',
            color: 'var(--color-gray-800)',
          }}
        />
        <span
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: 11,
            color: 'var(--color-gray-400)',
            border: '1px solid var(--color-gray-200)',
            borderRadius: 4,
            padding: '2px 5px',
            background: 'var(--color-gray-50)',
          }}
        >
          ⌘K
        </span>
      </div>

      {/* Right actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <NotificationDropdown />
        <UserDropdown />
      </div>
    </header>
  );
};

export default AppHeader;
