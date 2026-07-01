import { Theme } from '@/types/theme';

export const darkTheme: Theme = {
  name: 'dark',
  label: '深色主题',
  colors: {
    background: {
      primary: '#111827',
      secondary: '#1f2937',
      tertiary: '#374151',
    },
    foreground: {
      primary: '#f9fafb',
      secondary: '#d1d5db',
      tertiary: '#9ca3af',
    },
    primary: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
    },
    semantic: {
      success: '#22c55e',
      warning: '#f59e0b',
      error: '#ef4444',
      info: '#3b82f6',
    },
    border: {
      default: '#374151',
      strong: '#4b5563',
    },
  },
  card: {
    background: '#1f2937',
    border: '#374151',
    shadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
    hover: {
      background: '#374151',
      border: '#4b5563',
    },
  },
  button: {
    primary: {
      background: '#2563eb',
      text: '#ffffff',
      hover: { background: '#1d4ed8' },
    },
    secondary: {
      background: '#1f2937',
      text: '#d1d5db',
      border: '#4b5563',
      hover: { background: '#374151' },
    },
    ghost: {
      background: 'transparent',
      text: '#d1d5db',
      hover: { background: '#374151' },
    },
  },
  sidebar: {
    background: '#0f172a',
    text: '#f1f5f9',
    muted: '#94a3b8',
    active: {
      background: 'rgba(59, 130, 246, 0.3)',
      text: '#ffffff',
    },
    hover: {
      background: 'rgba(255, 255, 255, 0.1)',
    },
  },
  table: {
    header: {
      background: '#1f2937',
      text: '#9ca3af',
    },
    row: {
      background: '#111827',
      hover: '#1f2937',
      border: '#1f2937',
    },
  },
  input: {
    background: '#1f2937',
    border: '#4b5563',
    text: '#f9fafb',
    placeholder: '#6b7280',
    focus: {
      border: '#3b82f6',
      ring: 'rgba(59, 130, 246, 0.3)',
    },
  },
  badge: {
    success: { background: 'rgba(34, 197, 94, 0.2)', text: '#4ade80' },
    warning: { background: 'rgba(245, 158, 11, 0.2)', text: '#fbbf24' },
    error: { background: 'rgba(239, 68, 68, 0.2)', text: '#f87171' },
    info: { background: 'rgba(59, 130, 246, 0.2)', text: '#60a5fa' },
    purple: { background: 'rgba(168, 85, 247, 0.2)', text: '#c084fc' },
    gray: { background: 'rgba(107, 114, 128, 0.2)', text: '#9ca3af' },
  },
};
