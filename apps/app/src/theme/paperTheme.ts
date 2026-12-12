import { Platform } from 'react-native';
import { MD3DarkTheme, MD3LightTheme, configureFonts, type MD3Theme } from 'react-native-paper';
import type { AppTheme } from './theme';

const systemFontFamily = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  ios: 'System',
  default: 'sans-serif',
});

const paperFonts = configureFonts({ config: { fontFamily: systemFontFamily } });

/**
 * MD3 theme for the react-native-paper components that remain (TextInput, Menu,
 * Portal…), derived from the same tokens so they match in both schemes.
 * Prefer the `src/ui` primitives; this only keeps leftovers consistent.
 */
export function createPaperTheme(theme: AppTheme): MD3Theme {
  const base = theme.isDark ? MD3DarkTheme : MD3LightTheme;
  const c = theme.colors;
  const raised = theme.isDark ? '#2C2C2E' : c.bgElevated;
  return {
    ...base,
    dark: theme.isDark,
    roundness: 8,
    fonts: paperFonts,
    colors: {
      ...base.colors,
      primary: c.accent,
      onPrimary: c.onAccent,
      primaryContainer: c.accentTint,
      onPrimaryContainer: c.accent,
      secondary: c.textSecondary,
      onSecondary: c.bgBase,
      secondaryContainer: c.fillSecondary,
      onSecondaryContainer: c.textPrimary,
      tertiary: c.textSecondary,
      onTertiary: c.bgBase,
      tertiaryContainer: c.fillSecondary,
      onTertiaryContainer: c.textPrimary,
      background: c.bgGrouped,
      onBackground: c.textPrimary,
      surface: c.surface,
      onSurface: c.textPrimary,
      surfaceVariant: c.fillSecondary,
      onSurfaceVariant: c.textSecondary,
      surfaceDisabled: c.fillDisabled,
      onSurfaceDisabled: c.textTertiary,
      error: c.destructive,
      onError: c.onDestructive,
      errorContainer: c.destructiveTint,
      onErrorContainer: c.destructive,
      outline: c.border,
      outlineVariant: c.separator,
      inverseSurface: c.inverseSurface,
      inverseOnSurface: c.inverseText,
      inversePrimary: c.inverseAccent,
      shadow: c.shadow,
      scrim: c.overlay,
      backdrop: c.overlay,
      elevation: {
        level0: 'transparent',
        level1: raised,
        level2: raised,
        level3: raised,
        level4: raised,
        level5: raised,
      },
    },
  };
}
