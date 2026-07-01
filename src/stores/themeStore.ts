import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Theme } from '@/types/theme';
import { themes, lightTheme } from '@/themes';

interface ThemeState {
  theme: Theme;
  themeName: string;
  setTheme: (name: string) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: lightTheme,
      themeName: 'light',
      setTheme: (name: string) => {
        const theme = themes[name] || lightTheme;
        set({ theme, themeName: name });
      },
    }),
    {
      name: 'graduate-os-theme',
    }
  )
);
