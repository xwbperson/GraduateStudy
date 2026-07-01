import { Theme } from '@/types/theme';

export const glassmorphismTheme: Theme = {
  name: 'glassmorphism',
  label: '玻璃拟态',
  colors: {
    background: {
      primary: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 50%, #f5d5e0 100%)',
      secondary: 'rgba(255, 255, 255, 0.18)',
      tertiary: 'rgba(255, 255, 255, 0.12)',
    },
    foreground: {
      primary: '#1a1e33',
      secondary: '#2d3250',
      tertiary: '#464c6a',
    },
    primary: {
      50: '#eef2ff',
      100: '#e0e7ff',
      200: '#c7d2fe',
      300: '#a5b4fc',
      400: '#818cf8',
      500: '#6366f1',
      600: '#4f46e5',
      700: '#4338ca',
      800: '#3730a3',
      900: '#312e81',
    },
    semantic: {
      success: '#34d399',
      warning: '#fbbf24',
      error: '#f87171',
      info: '#818cf8',
    },
    border: {
      default: 'rgba(255, 255, 255, 0.35)',
      strong: 'rgba(255, 255, 255, 0.45)',
    },
  },
  card: {
    background: 'rgba(255, 255, 255, 0.18)',
    border: 'rgba(255, 255, 255, 0.35)',
    shadow: '0 20px 60px rgba(80, 90, 160, 0.16), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(60,50,100,0.06)',
    hover: {
      background: 'rgba(255, 255, 255, 0.22)',
      border: 'rgba(255, 255, 255, 0.45)',
    },
    blur: 'blur(24px) saturate(170%)',
    opacity: 0.18,
  },
  button: {
    primary: {
      background: 'rgba(99, 102, 241, 0.3)',
      text: '#4338ca',
      hover: { background: 'rgba(99, 102, 241, 0.4)' },
    },
    secondary: {
      background: 'rgba(255, 255, 255, 0.12)',
      text: '#2d3250',
      border: 'rgba(255, 255, 255, 0.35)',
      hover: { background: 'rgba(255, 255, 255, 0.22)' },
    },
    ghost: {
      background: 'transparent',
      text: '#464c6a',
      hover: { background: 'rgba(255, 255, 255, 0.15)' },
    },
  },
  sidebar: {
    background: 'rgba(255, 255, 255, 0.14)',
    text: '#1a1e33',
    muted: '#6b7194',
    active: {
      background: 'rgba(99, 102, 241, 0.14)',
      text: '#4338ca',
    },
    hover: {
      background: 'rgba(255, 255, 255, 0.12)',
    },
    border: '1px solid rgba(255, 255, 255, 0.35)',
    blur: 'blur(24px)',
  },
  table: {
    header: {
      background: 'rgba(255, 255, 255, 0.12)',
      text: '#6b7194',
    },
    row: {
      background: 'rgba(255, 255, 255, 0.08)',
      hover: 'rgba(255, 255, 255, 0.15)',
      border: 'rgba(255, 255, 255, 0.2)',
    },
  },
  input: {
    background: 'rgba(255, 255, 255, 0.32)',
    border: 'rgba(255, 255, 255, 0.35)',
    text: '#1a1e33',
    placeholder: '#6b7194',
    focus: {
      border: '#818cf8',
      ring: 'rgba(99, 102, 241, 0.12)',
    },
  },
  badge: {
    success: { background: 'rgba(52, 211, 153, 0.25)', text: '#047857' },
    warning: { background: 'rgba(251, 191, 36, 0.25)', text: '#92400e' },
    error: { background: 'rgba(248, 113, 113, 0.25)', text: '#b91c1c' },
    info: { background: 'rgba(129, 140, 248, 0.25)', text: '#4338ca' },
    purple: { background: 'rgba(192, 132, 252, 0.25)', text: '#7c3aed' },
    gray: { background: 'rgba(107, 113, 148, 0.2)', text: '#464c6a' },
  },
};
