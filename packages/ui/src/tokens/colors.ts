/**
 * Logicus Color Palette
 * Primary color: #667eea (Indigo)
 * Secondary color: #764ba2 (Purple)
 * Accent color: #f093fb (Pink)
 */

export const colors = {
  // Primary palette
  primary: {
    50: '#f0f4ff',
    100: '#e6ecfe',
    200: '#cdd9fd',
    300: '#a4b9fc',
    400: '#8b9ef9',
    500: '#667eea', // Primary color
    600: '#5568d3',
    700: '#4452b8',
    800: '#363d99',
    900: '#2a2d7a',
  },

  // Secondary palette
  secondary: {
    50: '#faf6ff',
    100: '#f5ebff',
    200: '#ead8ff',
    300: '#d9b8ff',
    400: '#c794ff',
    500: '#764ba2', // Secondary color
    600: '#6a3f92',
    700: '#5e3483',
    800: '#522974',
    900: '#461e65',
  },

  // Accent palette
  accent: {
    50: '#fff5fb',
    100: '#ffebf7',
    200: '#ffd7ed',
    300: '#ffb3e0',
    400: '#ff8fcf',
    500: '#f093fb', // Accent color
    600: '#e870ef',
    700: '#d84de3',
    800: '#c82ad7',
    900: '#b807cb',
  },

  // Semantic colors
  success: {
    50: '#f6ffed',
    100: '#f0f9ff',
    500: '#52c41a',
    700: '#389e0d',
    900: '#274e0f',
  },

  warning: {
    50: '#fffbe6',
    100: '#fff7cd',
    500: '#faad14',
    700: '#d48806',
    900: '#7a4203',
  },

  error: {
    50: '#fff1f0',
    100: '#ffccc7',
    500: '#ff4d4f',
    700: '#d9363e',
    900: '#7a0c11',
  },

  info: {
    50: '#e6f7ff',
    100: '#bae7ff',
    500: '#1890ff',
    700: '#0050b3',
    900: '#003a8c',
  },

  // Neutral palette (grayscale)
  neutral: {
    0: '#ffffff',
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#eeeeee',
    300: '#e0e0e0',
    400: '#bdbdbd',
    500: '#9e9e9e',
    600: '#757575',
    700: '#616161',
    800: '#424242',
    900: '#212121',
    950: '#121212',
  },

  // Gradients
  gradients: {
    primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    secondary: 'linear-gradient(135deg, #764ba2 0%, #f093fb 100%)',
    success: 'linear-gradient(135deg, #52c41a 0%, #85ce61 100%)',
    warning: 'linear-gradient(135deg, #faad14 0%, #ffc53d 100%)',
    error: 'linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%)',
  },
};

export default colors;
