/**
 * Logicus Responsive Breakpoints
 */

export const breakpoints = {
  xs: '0px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
};

export const mediaQueries = {
  xs: '@media (min-width: 0px)',
  sm: '@media (min-width: 640px)',
  md: '@media (min-width: 768px)',
  lg: '@media (min-width: 1024px)',
  xl: '@media (min-width: 1280px)',
  '2xl': '@media (min-width: 1536px)',

  // Down queries
  'sm-down': '@media (max-width: 639px)',
  'md-down': '@media (max-width: 767px)',
  'lg-down': '@media (max-width: 1023px)',
  'xl-down': '@media (max-width: 1279px)',
  '2xl-down': '@media (max-width: 1535px)',
};

export default breakpoints;
