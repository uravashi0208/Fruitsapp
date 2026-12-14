// ============================================================
// Light theme only. Dark mode was removed on purpose: one calm,
// consistent look is easier to keep polished than two.
// `useTheme` is kept as a stub so existing admin code keeps compiling.
// ============================================================
import React, { useEffect } from 'react';

export type ThemeMode = 'light';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-bs-theme', 'light');
    root.classList.remove('dark', 'admin-dark');
    try { localStorage.removeItem('vf_theme'); localStorage.removeItem('vf_admin_theme'); } catch { /* ignore */ }
  }, []);
  return <>{children}</>;
};

export const useTheme = () => ({ theme: 'light' as ThemeMode, toggleTheme: () => {}, setTheme: (_: ThemeMode) => {} });
