/**
 * Logicus Shadow System
 */

export const shadows = {
  none: 'none',

  // Soft shadows
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',

  // Base shadows
  base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',

  // Large shadows
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',

  // Inner shadows
  inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.05)',
  'inner-md': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.1)',
  'inner-lg': 'inset 0 2px 8px 0 rgba(0, 0, 0, 0.15)',

  // Colored shadows
  'primary-sm': '0 2px 8px rgba(102, 126, 234, 0.15)',
  'primary-md': '0 4px 12px rgba(102, 126, 234, 0.25)',
  'primary-lg': '0 8px 24px rgba(102, 126, 234, 0.35)',

  'success-sm': '0 2px 8px rgba(82, 196, 26, 0.15)',
  'success-md': '0 4px 12px rgba(82, 196, 26, 0.25)',

  'error-sm': '0 2px 8px rgba(255, 77, 79, 0.15)',
  'error-md': '0 4px 12px rgba(255, 77, 79, 0.25)',

  'warning-sm': '0 2px 8px rgba(250, 173, 20, 0.15)',
  'warning-md': '0 4px 12px rgba(250, 173, 20, 0.25)',
};

export default shadows;
