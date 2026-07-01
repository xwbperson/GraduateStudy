import React, { useEffect } from 'react';
import { useTheme } from '@/hooks/useTheme';

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const { theme, themeName, isGlass } = useTheme();

  useEffect(() => {
    const root = document.documentElement;

    // 背景色
    root.style.setProperty('--bg-primary', theme.colors.background.primary);
    root.style.setProperty('--bg-secondary', theme.colors.background.secondary);
    root.style.setProperty('--bg-tertiary', theme.colors.background.tertiary);

    // 前景色
    root.style.setProperty('--fg-primary', theme.colors.foreground.primary);
    root.style.setProperty('--fg-secondary', theme.colors.foreground.secondary);
    root.style.setProperty('--fg-tertiary', theme.colors.foreground.tertiary);

    // 主色调
    Object.entries(theme.colors.primary).forEach(([key, value]) => {
      root.style.setProperty(`--primary-${key}`, value);
    });

    // 语义色
    root.style.setProperty('--success', theme.colors.semantic.success);
    root.style.setProperty('--warning', theme.colors.semantic.warning);
    root.style.setProperty('--error', theme.colors.semantic.error);
    root.style.setProperty('--info', theme.colors.semantic.info);

    // 边框
    root.style.setProperty('--border-default', theme.colors.border.default);
    root.style.setProperty('--border-strong', theme.colors.border.strong);

    // 卡片
    root.style.setProperty('--card-bg', theme.card.background);
    root.style.setProperty('--card-border', theme.card.border);
    root.style.setProperty('--card-shadow', theme.card.shadow);

    // 侧边栏
    root.style.setProperty('--sidebar-bg', theme.sidebar.background);
    root.style.setProperty('--sidebar-text', theme.sidebar.text);
    root.style.setProperty('--sidebar-muted', theme.sidebar.muted);

    // 设置主题类名
    root.className = '';
    root.classList.add(`theme-${themeName}`);

    // 玻璃拟态特殊处理
    if (isGlass) {
      root.classList.add('theme-glass');
    }
  }, [theme, themeName, isGlass]);

  return <>{children}</>;
}
