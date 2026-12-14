/**
 * adminTheme.ts
 * Design tokens extracted from TailAdmin (Tailwind CSS v4 admin theme)
 * Applied to styled-components for the Vegefoods admin panel.
 */
export const adminTheme = {
  colors: {
    // ── Sidebar ──────────────────────────────────────────────
    sidebarBg:       '#ffffff',
    sidebarBgDark:   '#123025',
    sidebarBorder:   '#c0dad0',
    sidebarText:     '#47675b',
    sidebarActive:   '#399573',
    sidebarActiveBg: '#d0ece2',
    sidebarHover:    '#e2f1ec',

    // ── Main background ───────────────────────────────────────
    bg:           '#e2f1ec',
    surface:      '#ffffff',
    surfaceAlt:   '#e2f1ec',
    border:       '#c0dad0',

    // ── Brand (TailAdmin brand-500 = #399573) ─────────────────
    primary:      '#399573',
    primaryDark:  '#2d785c',
    primaryLight: '#6ac7a5',
    primaryGhost: 'rgba(57,149,115,0.08)',

    // ── Status ────────────────────────────────────────────────
    success:    '#379271',
    successBg:  '#f0f9f6',
    warning:    '#cca750',
    warningBg:  '#faf7ef',
    danger:     '#ca695e',
    dangerBg:   '#fcf5f4',
    info:       '#44b38a',
    infoBg:     '#f4fbf8',

    // ── Text ──────────────────────────────────────────────────
    textPrimary:   '#14261f',
    textSecondary: '#47675b',
    textMuted:     '#98b3a9',
    textWhite:     '#ffffff',

    // ── Gradient KPI cards ────────────────────────────────────
    card1: 'linear-gradient(135deg,#399573 0%,#2d785c 100%)',
    card2: 'linear-gradient(135deg,#44b38a 0%,#2d775c 100%)',
    card3: 'linear-gradient(135deg,#cca750 0%,#92732b 100%)',
    card4: 'linear-gradient(135deg,#ca695e 0%,#993d33 100%)',
  },

  fonts: {
    body:    "'Outfit', 'Segoe UI', sans-serif",
    heading: "'Outfit', 'Segoe UI', sans-serif",
    mono:    "'JetBrains Mono', 'Fira Code', monospace",
  },

  radii: {
    sm:   '6px',
    md:   '10px',
    lg:   '14px',
    xl:   '20px',
    full: '9999px',
  },

  shadows: {
    xs:   '0px 1px 2px 0px rgba(16,40,31,0.05)',
    sm:   '0px 1px 3px 0px rgba(16,40,31,0.1),0px 1px 2px 0px rgba(16,40,31,0.06)',
    md:   '0px 4px 8px -2px rgba(16,40,31,0.1),0px 2px 4px -2px rgba(16,40,31,0.06)',
    lg:   '0px 12px 16px -4px rgba(16,40,31,0.08),0px 4px 6px -2px rgba(16,40,31,0.03)',
    card: '0px 1px 3px 0px rgba(16,40,31,0.1),0px 1px 2px 0px rgba(16,40,31,0.06)',
    focus:'0px 0px 0px 4px rgba(57,149,115,0.12)',
  },

  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    '2xl': '3rem',
  },

  transitions: {
    fast: '0.15s ease',
    base: '0.25s ease',
  },

  sidebar: {
    width:          '290px',
    collapsedWidth: '90px',
  },

  zIndex: {
    sidebar:  200,
    topbar:   100,
    modal:    400,
    toast:    500,
    overlay:  300,
  },
} as const;

export type AdminTheme = typeof adminTheme;
