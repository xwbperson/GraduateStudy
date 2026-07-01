import { Theme } from '@/types/theme';
import { lightTheme } from './light';
import { warmTheme } from './warm';
import { darkTheme } from './dark';
import { academicTheme } from './academic';
import { monochromeTheme } from './monochrome';
import { glassmorphismTheme } from './glassmorphism';

export const themes: Record<string, Theme> = {
  light: lightTheme,
  warm: warmTheme,
  academic: academicTheme,
  dark: darkTheme,
  monochrome: monochromeTheme,
  glassmorphism: glassmorphismTheme,
};

export const themeList = Object.values(themes);

export { lightTheme } from './light';
export { warmTheme } from './warm';
export { darkTheme } from './dark';
export { academicTheme } from './academic';
export { monochromeTheme } from './monochrome';
export { glassmorphismTheme } from './glassmorphism';
