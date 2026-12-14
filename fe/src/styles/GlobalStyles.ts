// ============================================================
// VEGEFOODS — Global Styles  (upgraded)
// • CSS custom properties for every token
// • Enhanced scrollbar, selection, focus ring
// • Utility classes for common patterns
// ============================================================
import { createGlobalStyle } from 'styled-components';
import { theme } from './theme';

export const GlobalStyles = createGlobalStyle`

  :root {
    --c-primary:       ${theme.colors.primary};
    --c-primary-dark:  ${theme.colors.primaryDark};
    --c-primary-light: ${theme.colors.primaryLight};
    --c-primary-ghost: ${theme.colors.primaryGhost};
    --c-dark:          ${theme.colors.dark};
    --c-text:          ${theme.colors.text};
    --c-text-dark:     ${theme.colors.textDark};
    --c-text-muted:    ${theme.colors.textMuted};
    --c-text-light:    ${theme.colors.textLight};
    --c-white:         ${theme.colors.white};
    --c-off-white:     ${theme.colors.offWhite};
    --c-border:        ${theme.colors.border};
    --c-border-mid:    ${theme.colors.borderMid};
    --c-success:       ${theme.colors.success};
    --c-warning:       ${theme.colors.warning};
    --c-danger:        ${theme.colors.danger};
    --c-info:          ${theme.colors.info};
    --shadow-btn:      ${theme.shadows.btn};
    --shadow-card:     ${theme.shadows.card};
    --shadow-nav:      ${theme.shadows.nav};
    --shadow-hover:    ${theme.shadows.hover};
    --t-base:   ${theme.transitions.base};
    --t-fast:   ${theme.transitions.fast};
    --t-slow:   ${theme.transitions.slow};
    --t-spring: ${theme.transitions.spring};
    --r-md:   ${theme.radii.md};
    --r-pill: ${theme.radii.pill};
  }

  /* Legacy bridge: only what un-migrated styled-components pages still rely on.
     Reset/body/typography now come from Bootstrap + styles/common.css. */
  ul, ol { list-style: none; padding: 0; margin: 0; }
  button { font-family: inherit; }

  /* Utility classes */
  .skeleton {
    background: linear-gradient(90deg, #c0dad0 25%, #f8f8f8 50%, #c0dad0 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s ease infinite;
    border-radius: 4px;
  }
  .visually-hidden {
    position: absolute; width: 1px; height: 1px;
    padding: 0; margin: -1px; overflow: hidden;
    clip: rect(0,0,0,0); white-space: nowrap; border: 0;
  }

  /* Global @keyframes */
  @keyframes fadeInUp   { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes fadeIn     { from { opacity: 0; } to { opacity: 1; } }
  @keyframes spin       { to { transform: rotate(360deg); } }
  @keyframes scaleIn    { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
  @keyframes slideDown  { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes toastSlide { from { opacity: 0; transform: translateX(100px); } to { opacity: 1; transform: translateX(0); } }
  @keyframes pulse      { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
  @keyframes shimmer    { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
  @keyframes float      { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  @keyframes gentlePulse {
    0%,100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(57,149,115,0.4); }
    50%      { transform: scale(1.02); box-shadow: 0 0 0 10px rgba(57,149,115,0); }
  }
`;
