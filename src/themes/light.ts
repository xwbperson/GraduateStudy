import { Theme } from '@/types/theme';

export const lightTheme: Theme = {
  name: 'light',
  label: '浅色主题',
  colors: {
    background: {
      primary: '#f9fafb',
      secondary: '#ffffff',
      tertiary: '#f3f4f6',
    },
    foreground: {
      primary: '#111827',
      secondary: '#4b5563',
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
      default: '#e5e7eb',
      strong: '#d1d5db',
    },
  },
  card: {
    background: '#ffffff',
    border: '#e5e7eb',
    shadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    hover: {
      background: '#f9fafb',
      border: '#d1d5db',
    },
  },
  button: {
    primary: {
      background: '#2563eb',
      text: '#ffffff',
      hover: { background: '#1d4ed8' },
    },
    secondary: {
      background: '#ffffff',
      text: '#374151',
      border: '#d1d5db',
      hover: { background: '#f9fafb' },
    },
    ghost: {
      background: 'transparent',
      text: '#4b5563',
      hover: { background: '#f3f4f6' },
    },
  },
  sidebar: {
    background: '#111827',
    text: '#f9fafb',
    muted: '#9ca3af',
    active: {
      background: 'rgba(59, 130, 246, 0.2)',
      text: '#ffffff',
    },
    hover: {
      background: 'rgba(255, 255, 255, 0.08)',
    },
  },
  table: {
    header: {
      background: '#f9fafb',
      text: '#6b7280',
    },
    row: {
      background: '#ffffff',
      hover: '#f9fafb',
      border: '#f3f4f6',
    },
  },
  input: {
    background: '#f9fafb',
    border: '#d1d5db',
    text: '#111827',
    placeholder: '#9ca3af',
    focus: {
      border: '#3b82f6',
      ring: 'rgba(59, 130, 246, 0.2)',
    },
  },
  badge: {
    success: { background: '#dcfce7', text: '#15803d' },
    warning: { background: '#fef3c7', text: '#d97706' },
    error: { background: '#fee2e2', text: '#dc2626' },
    info: { background: '#dbeafe', text: '#1d4ed8' },
    purple: { background: '#f3e8ff', text: '#9333ea' },
    gray: { background: '#f3f4f6', text: '#4b5563' },
  },
};
