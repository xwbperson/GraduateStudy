import { Theme } from '@/types/theme';

export const warmTheme: Theme = {
  name: 'warm',
  label: '护眼暖色',
  colors: {
    background: {
      primary: '#f7f5ef',
      secondary: '#fffdf8',
      tertiary: '#efede4',
    },
    foreground: {
      primary: '#252821',
      secondary: '#596052',
      tertiary: '#858b7d',
    },
    primary: {
      50: '#eaf3e7',
      100: '#d7e8d2',
      200: '#b8d5af',
      300: '#96be8b',
      400: '#74a66b',
      500: '#557f4d',
      600: '#43673d',
      700: '#334f30',
      800: '#243824',
      900: '#172419',
    },
    semantic: {
      success: '#557f4d',
      warning: '#a46b22',
      error: '#a4473f',
      info: '#3d6f8f',
    },
    border: {
      default: 'rgba(52, 58, 45, 0.13)',
      strong: 'rgba(52, 58, 45, 0.22)',
    },
  },
  card: {
    background: '#fffdf8',
    border: 'rgba(52, 58, 45, 0.13)',
    shadow: '0 12px 30px rgba(52, 58, 45, 0.08)',
    hover: {
      background: '#fbf8f0',
      border: 'rgba(52, 58, 45, 0.22)',
    },
  },
  button: {
    primary: {
      background: '#557f4d',
      text: '#ffffff',
      hover: { background: '#43673d' },
    },
    secondary: {
      background: '#fffdf8',
      text: '#252821',
      border: 'rgba(52, 58, 45, 0.18)',
      hover: { background: '#efede4' },
    },
    ghost: {
      background: 'transparent',
      text: '#596052',
      hover: { background: '#efede4' },
    },
  },
  sidebar: {
    background: '#2d3428',
    text: '#f6f4eb',
    muted: 'rgba(246, 244, 235, 0.66)',
    active: {
      background: 'rgba(255, 253, 248, 0.16)',
      text: '#ffffff',
    },
    hover: {
      background: 'rgba(255, 253, 248, 0.1)',
    },
  },
  table: {
    header: {
      background: '#efede4',
      text: '#596052',
    },
    row: {
      background: '#fffdf8',
      hover: '#fbf8f0',
      border: 'rgba(52, 58, 45, 0.13)',
    },
  },
  input: {
    background: '#fffdf8',
    border: 'rgba(52, 58, 45, 0.18)',
    text: '#252821',
    placeholder: '#858b7d',
    focus: {
      border: '#557f4d',
      ring: 'rgba(85, 127, 77, 0.28)',
    },
  },
  badge: {
    success: { background: '#eaf3e7', text: '#43673d' },
    warning: { background: '#f5ead7', text: '#8a5719' },
    error: { background: '#f5e5e1', text: '#a4473f' },
    info: { background: '#e3edf3', text: '#315a75' },
    purple: { background: '#eee8f3', text: '#6d5a87' },
    gray: { background: '#efede4', text: '#596052' },
  },
};
