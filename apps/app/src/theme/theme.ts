import { ColorTokens, darkColors, elevate, lightColors } from './colors';
import { fonts, layout, motion, radius, space, typography } from './tokens';

export type ColorSchemeName = 'light' | 'dark';

export interface AppTheme {
  scheme: ColorSchemeName;
  isDark: boolean;
  /** True inside a Sheet / Dialog: colours are raised one level. */
  elevated: boolean;
  colors: ColorTokens;
  space: typeof space;
  radius: typeof radius;
  typography: typeof typography;
  fonts: typeof fonts;
  layout: typeof layout;
  motion: typeof motion;
}

function build(scheme: ColorSchemeName, elevated: boolean): AppTheme {
  const isDark = scheme === 'dark';
  const base = isDark ? darkColors : lightColors;
  return {
    scheme,
    isDark,
    elevated,
    colors: elevated ? elevate(base, isDark) : base,
    space,
    radius,
    typography,
    fonts,
    layout,
    motion,
  };
}

/** The four theme objects are built once: identity is stable, so they can key caches. */
export const themes = {
  light: build('light', false),
  dark: build('dark', false),
  lightElevated: build('light', true),
  darkElevated: build('dark', true),
} as const;

export function getTheme(scheme: ColorSchemeName, elevated = false): AppTheme {
  if (scheme === 'dark') return elevated ? themes.darkElevated : themes.dark;
  return elevated ? themes.lightElevated : themes.light;
}
