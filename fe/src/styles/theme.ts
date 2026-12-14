// ============================================================
// VEGEFOODS — Design Tokens
// Extracted from original Colorlib Bootstrap 4 template
// LEGACY tokens for not-yet-migrated pages. Values mirror styles/theme.css (Harvest Noir).
// New code: use Bootstrap classes + vf- classes, NOT this file.
// ============================================================
export const theme = {
  colors: {
    // Brand greens — matches original #46ae88
    primary:       '#2a5a43',
    primaryDark:   '#1f4733',   // darker shade for gradients/hover
    primaryHover:  '#2d785c',   // alias
    primaryLight:  '#5d9a79',   // lighter tint
    primaryGhost:  'rgba(70,174,136,0.08)',
    primaryLight2: 'rgba(42,90,67,0.10)',

    // Neutrals
    dark:          '#000000',
    darkBg:        '#0c1612',
    text:          '#5a6a60',
    textDark:      '#0e2018',
    textMuted:     'rgba(0,0,0,0.5)',
    textLight:     '#b3b3b3',
    white:         '#ffffff',
    offWhite:      '#f1ede0',
    surface:       '#faf8f1',
    surfaceAlt:    '#e7e2d2',
    border:        '#d9d4c3',
    borderMid:     '#dee6e3',

    // Service icon bg colours (original .bg-color-1 thru 4)
    bgColor1:      '#2a5a43',
    bgColor2:      '#c8f25a',
    bgColor3:      '#0c1612',
    bgColor4:      '#a8d63b',
    bgColor5:      '#f1ede0',

    // Semantic
    success:       '#399674',
    info:          '#399674',
    warning:       '#c79e3f',
    danger:        '#c4594d',

    // Overlays / shadows
    shadow:        'rgba(0,0,0,0.09)',
    overlay:       'rgba(0,0,0,0.5)',
  },

  fonts: {
    body:    '"Poppins", Arial, sans-serif',
    heading: '"Poppins", Arial, sans-serif',
    serif:   '"Lora", Georgia, serif',
    display: '"Amatic SC", cursive',
    mono:    'SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    accent:  '"Amatic SC", cursive',
  },

  fontSizes: {
    xs:   '11px',
    sm:   '12px',
    base: '15px',
    md:   '16px',
    lg:   '18px',
    xl:   '20px',
    '2xl': '24px',
    '3xl': '30px',
    '4xl': '40px',
    '5xl': '8vw',
  },

  fontWeights: {
    light:     300,
    normal:    400,
    medium:    500,
    semibold:  600,
    bold:      700,
    extrabold: 800,
  },

  spacing: {
    xs:   '5px',
    sm:   '10px',
    md:   '15px',
    lg:   '20px',
    xl:   '30px',
    '2xl': '40px',
    '3xl': '6em',
    '4xl': '7em',
    '5xl': '8em',
  },

  radii: {
    sm:   '0px',
    md:   '4px',
    lg:   '30px',
    full: '50%',
    pill: '30px',
  },

  shadows: {
    btn:  '0px 24px 36px -11px rgba(0,0,0,0.09)',
    card: '0px 10px 34px -20px rgba(0,0,0,0.41)',
    nav:  '0 0 10px 0 rgba(0,0,0,0.1)',
    sm:   '0 1px 4px rgba(0,0,0,0.08)',
    md:   '0 4px 16px rgba(0,0,0,0.1)',
    lg:   '0 8px 32px rgba(0,0,0,0.12)',
    xl:   '0 20px 60px rgba(0,0,0,0.15)',
    hover:'0 12px 40px rgba(70,174,136,0.22)',
  },

  transitions: {
    base:   '.3s all ease',
    fast:   '.15s all ease',
    slow:   '.5s all ease',
    spring: '.5s cubic-bezier(0.34,1.56,0.64,1)',
  },

  breakpoints: {
    xs:  '480px',
    sm:  '576px',
    md:  '768px',
    lg:  '992px',
    xl:  '1200px',
    '2xl': '1400px',
  },

  zIndex: {
    base:     0,
    raised:   10,
    nav:      3,
    dropdown: 100,
    sticky:   200,
    overlay:  300,
    modal:    400,
    toast:    500,
    loader:   9999,
  },
} as const;

export type Theme = typeof theme;
