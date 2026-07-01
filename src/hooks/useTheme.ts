import { useThemeStore } from '@/stores/themeStore';

export function useTheme() {
  const { theme, themeName, setTheme } = useThemeStore();

  return {
    theme,
    themeName,
    setTheme,
    isDark: themeName === 'dark' || themeName === 'monochrome',
    isGlass: themeName === 'glassmorphism',
  };
}
