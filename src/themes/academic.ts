import { Theme } from '@/types/theme';

export const academicTheme: Theme = {
  name: 'academic',
  label: '学术风格',
  colors: {
    background: {
      primary: '#f6f7f5',
      secondary: '#ffffff',
      tertiary: '#f1f4f0',
    },
    foreground: {
      primary: '#20251f',
      secondary: '#5c645c',
      tertiary: '#7d857d',
    },
    primary: {
      50: '#e2f0eb',
      100: '#c8e3d8',
      200: '#a3d1be',
      300: '#7ebfa4',
      400: '#5aad8a',
      500: '#2f6f62',
      600: '#23584e',
      700: '#1a423a',
      800: '#122d27',
      900: '#0b1a16',
    },
    semantic: {
      success: '#2f6f62',
      warning: '#9a6a19',
      error: '#a84242',
      info: '#2f5f9f',
    },
    border: {
      default: 'rgba(32, 37, 31, 0.11)',
      strong: 'rgba(32, 37, 31, 0.18)',
    },
  },
  card: {
    background: '#ffffff',
    border: 'rgba(32, 37, 31, 0.11)',
    shadow: '0 14px 36px rgba(32, 37, 31, 0.08)',
    hover: {
      background: '#fbfcfa',
      border: 'rgba(32, 37, 31, 0.18)',
    },
  },
  button: {
    primary: {
      background: '#2f6f62',
      text: '#ffffff',
      hover: { background: '#23584e' },
    },
    secondary: {
      background: '#ffffff',
      text: '#20251f',
      border: 'rgba(32, 37, 31, 0.11)',
      hover: { background: '#f1f4f0' },
    },
    ghost: {
      background: 'transparent',
      text: '#5c645c',
      hover: { background: '#f1f4f0' },
    },
  },
  sidebar: {
    background: '#24312b',
    text: '#ecf2ed',
    muted: 'rgba(236, 242, 237, 0.64)',
    active: {
      background: 'rgba(255, 255, 255, 0.14)',
      text: '#ffffff',
    },
    hover: {
      background: 'rgba(255, 255, 255, 0.08)',
    },
  },
  table: {
    header: {
      background: '#f1f4f0',
      text: '#5c645c',
    },
    row: {
      background: '#ffffff',
      hover: '#fbfcfa',
      border: 'rgba(32, 37, 31, 0.11)',
    },
  },
  input: {
    background: '#ffffff',
    border: 'rgba(32, 37, 31, 0.11)',
    text: '#20251f',
    placeholder: '#7d857d',
    focus: {
      border: '#2f6f62',
      ring: 'rgba(47, 111, 98, 0.38)',
    },
  },
  badge: {
    success: { background: '#e2f0eb', text: '#23584e' },
    warning: { background: '#f7eedb', text: '#9a6a19' },
    error: { background: '#f7e7e5', text: '#a84242' },
    info: { background: '#e7eefb', text: '#2f5f9f' },
    purple: { background: '#ece9f7', text: '#6354a4' },
    gray: { background: '#f1f4f0', text: '#5c645c' },
  },
};
