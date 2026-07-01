export interface ThemeColors {
  background: {
    primary: string;
    secondary: string;
    tertiary: string;
    gradient?: string;
  };
  foreground: {
    primary: string;
    secondary: string;
    tertiary: string;
  };
  primary: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
  };
  semantic: {
    success: string;
    warning: string;
    error: string;
    info: string;
  };
  border: {
    default: string;
    strong: string;
  };
}

export interface ThemeCard {
  background: string;
  border: string;
  shadow: string;
  hover: {
    background: string;
    border: string;
  };
  blur?: string;
  opacity?: number;
}

export interface ThemeButton {
  primary: {
    background: string;
    text: string;
    hover: { background: string };
  };
  secondary: {
    background: string;
    text: string;
    border: string;
    hover: { background: string };
  };
  ghost: {
    background: string;
    text: string;
    hover: { background: string };
  };
}

export interface ThemeSidebar {
  background: string;
  text: string;
  muted: string;
  active: {
    background: string;
    text: string;
  };
  hover: {
    background: string;
  };
  border?: string;
  blur?: string;
}

export interface ThemeTable {
  header: {
    background: string;
    text: string;
  };
  row: {
    background: string;
    hover: string;
    border: string;
  };
}

export interface ThemeInput {
  background: string;
  border: string;
  text: string;
  placeholder: string;
  focus: {
    border: string;
    ring: string;
  };
}

export interface ThemeBadge {
  success: { background: string; text: string };
  warning: { background: string; text: string };
  error: { background: string; text: string };
  info: { background: string; text: string };
  purple: { background: string; text: string };
  gray: { background: string; text: string };
}

export interface Theme {
  name: string;
  label: string;
  colors: ThemeColors;
  card: ThemeCard;
  button: ThemeButton;
  sidebar: ThemeSidebar;
  table: ThemeTable;
  input: ThemeInput;
  badge: ThemeBadge;
}
