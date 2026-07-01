import { Theme } from '@/types/theme';
import { lightTheme } from './light';
import { darkTheme } from './dark';
import { academicTheme } from './academic';
import { glassmorphismTheme } from './glassmorphism';

export const themes: Record<string, Theme> = {
  light: lightTheme,
  dark: darkTheme,
  academic: academicTheme,
  glassmorphism: glassmorphismTheme,
};

export const themeList = Object.values(themes);

export { lightTheme } from './light';
export { darkTheme } from './dark';
export { academicTheme } from './academic';
export { glassmorphismTheme } from './glassmorphism';
