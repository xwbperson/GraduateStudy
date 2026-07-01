import { Theme } from '@/types/theme';

export const monochromeTheme: Theme = {
  name: 'monochrome',
  label: '黑白终端',
  colors: {
    background: {
      primary: '#050505',
      secondary: '#0f0f0f',
      tertiary: '#1a1a1a',
    },
    foreground: {
      primary: '#ffffff',
      secondary: '#d4d4d4',
      tertiary: '#8a8a8a',
    },
    primary: {
      50: '#050505',
      100: '#0f0f0f',
      200: '#171717',
      300: '#262626',
      400: '#404040',
      500: '#050505',
      600: '#ffffff',
      700: '#ffffff',
      800: '#d4d4d4',
      900: '#a3a3a3',
    },
    semantic: {
      success: '#f5f5f5',
      warning: '#d4d4d4',
      error: '#ffffff',
      info: '#e5e5e5',
    },
    border: {
      default: '#333333',
      strong: '#666666',
    },
  },
  card: {
    background: '#0f0f0f',
    border: '#333333',
    shadow: '0 0 0 1px rgba(255, 255, 255, 0.04), 0 18px 40px rgba(0, 0, 0, 0.55)',
    hover: {
      background: '#171717',
      border: '#666666',
    },
  },
  button: {
    primary: {
      background: '#050505',
      text: '#ffffff',
      hover: { background: '#171717' },
    },
    secondary: {
      background: '#0f0f0f',
      text: '#ffffff',
      border: '#666666',
      hover: { background: '#1a1a1a' },
    },
    ghost: {
      background: 'transparent',
      text: '#d4d4d4',
      hover: { background: '#1a1a1a' },
    },
  },
  sidebar: {
    background: '#000000',
    text: '#ffffff',
    muted: '#8a8a8a',
    active: {
      background: '#ffffff',
      text: '#000000',
    },
    hover: {
      background: '#1a1a1a',
    },
    border: '1px solid #333333',
  },
  table: {
    header: {
      background: '#171717',
      text: '#d4d4d4',
    },
    row: {
      background: '#0f0f0f',
      hover: '#1a1a1a',
      border: '#333333',
    },
  },
  input: {
    background: '#050505',
    border: '#666666',
    text: '#ffffff',
    placeholder: '#8a8a8a',
    focus: {
      border: '#ffffff',
      ring: 'rgba(255, 255, 255, 0.28)',
    },
  },
  badge: {
    success: { background: '#050505', text: '#ffffff' },
    warning: { background: '#050505', text: '#ffffff' },
    error: { background: '#050505', text: '#ffffff' },
    info: { background: '#050505', text: '#ffffff' },
    purple: { background: '#050505', text: '#ffffff' },
    gray: { background: '#050505', text: '#ffffff' },
  },
};
