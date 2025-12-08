// Design Token System - Bold & Vibrant Theme
// Based on user's choice of Design B for modern, energetic feel

export const colors = {
  // Primary Colors - Bold & Vibrant
  primary: {
    main: '#7C3AED',      // Violet - primary brand color
    light: '#A78BFA',     // Light violet
    dark: '#6D28D9',      // Dark violet
    lighter: '#EDE9FE',   // Lightest violet (for backgrounds)
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
  },

  // Secondary Colors - Vibrant & Energetic
  secondary: {
    main: '#EC4899',      // Pink - accent color
    light: '#F472B6',     // Light pink
    dark: '#DB2777',      // Dark pink
    lighter: '#FCE7F3',   // Lightest pink
    gradient: 'linear-gradient(135deg, #EC4899 0%, #DB2777 100%)',
  },

  // Tertiary Colors - Teal
  tertiary: {
    main: '#14B8A6',      // Teal - complementary color
    light: '#2DD4BF',     // Light teal
    dark: '#0D9488',      // Dark teal
    lighter: '#CCFBF1',   // Lightest teal
    gradient: 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)',
  },

  // Status Colors
  success: '#10B981',     // Green
  error: '#EF4444',       // Red
  warning: '#F59E0B',     // Amber
  info: '#3B82F6',        // Blue

  // Neutral Colors
  neutral: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },

  // Semantic Colors
  text: {
    primary: '#111827',
    secondary: '#6B7280',
    tertiary: '#9CA3AF',
    inverse: '#F9FAFB',
  },

  background: {
    primary: '#FFFFFF',
    secondary: '#F9FAFB',
    tertiary: '#F3F4F6',
  },

  border: {
    light: '#E5E7EB',
    main: '#D1D5DB',
    dark: '#9CA3AF',
  },
};

// Typography Tokens
export const typography = {
  fontFamily: {
    primary: "'Poppins', sans-serif",  // Bold, rounded font
    secondary: "'Inter', sans-serif",   // Clean, modern fallback
    mono: "'Fira Code', monospace",
  },

  fontSize: {
    xs: '0.75rem',      // 12px
    sm: '0.875rem',     // 14px
    base: '1rem',       // 16px
    lg: '1.125rem',     // 18px
    xl: '1.25rem',      // 20px
    '2xl': '1.5rem',    // 24px
    '3xl': '1.875rem',  // 30px
    '4xl': '2.25rem',   // 36px
    '5xl': '3rem',      // 48px
  },

  fontWeight: {
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },

  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
    loose: 2,
  },
};

// Spacing Tokens - Compact (12-16px grid)
export const spacing = {
  0: '0',
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  8: '2rem',      // 32px
  10: '2.5rem',   // 40px
  12: '3rem',     // 48px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
  24: '6rem',     // 96px
};

// Border Radius Tokens - Bold & Rounded
export const borderRadius = {
  none: '0',
  sm: '0.375rem',    // 6px
  base: '0.5rem',    // 8px
  md: '0.75rem',     // 12px
  lg: '1rem',        // 16px
  xl: '1.5rem',      // 24px
  '2xl': '2rem',     // 32px
  full: '9999px',    // Full circle
};

// Shadow Tokens - Modern & Subtle
export const shadows = {
  none: 'none',
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',

  // Vibrant shadows for elevated elements
  vibrant: {
    sm: '0 2px 4px rgba(124, 58, 237, 0.15)',
    md: '0 4px 12px rgba(124, 58, 237, 0.2)',
    lg: '0 8px 24px rgba(124, 58, 237, 0.25)',
  },
};

// Transition/Animation Tokens
export const transitions = {
  fast: '150ms ease-in-out',
  base: '250ms ease-in-out',
  slow: '350ms ease-in-out',
};

// Z-Index Tokens
export const zIndex = {
  hide: -1,
  auto: 'auto',
  base: 0,
  dropdown: 1000,
  sticky: 1020,
  fixed: 1030,
  modalBackdrop: 1040,
  modal: 1050,
  popover: 1060,
  tooltip: 1070,
};

// Component-Specific Tokens
export const components = {
  button: {
    paddingX: spacing[4],
    paddingY: spacing[3],
    borderRadius: borderRadius.md,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    transition: transitions.fast,
  },

  card: {
    borderRadius: borderRadius.lg,
    padding: spacing[5],
    shadow: shadows.md,
    transition: transitions.base,
  },

  input: {
    borderRadius: borderRadius.md,
    padding: spacing[3],
    paddingX: spacing[4],
    fontSize: typography.fontSize.base,
    borderColor: colors.border.light,
    transition: transitions.fast,
  },

  badge: {
    borderRadius: borderRadius.full,
    padding: `${spacing[1]} ${spacing[3]}`,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
};

// Responsive Breakpoints
export const breakpoints = {
  xs: '320px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
};

// Utility Export
export const designTokens = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  transitions,
  zIndex,
  components,
  breakpoints,
};

export default designTokens;
