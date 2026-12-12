import React, { createContext, ReactNode, useContext } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { AppTheme, ColorSchemeName, getTheme } from './theme';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

const ThemeContext = createContext<AppTheme | null>(null);

interface ThemeProviderProps {
  /** 'system' (default) follows the OS via useColorScheme. */
  colorScheme?: ColorSchemePreference;
  children: ReactNode;
}

export function useResolvedScheme(preference: ColorSchemePreference = 'system'): ColorSchemeName {
  const system = useColorScheme();
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ colorScheme = 'system', children }: ThemeProviderProps) {
  const scheme = useResolvedScheme(colorScheme);
  return <ThemeContext.Provider value={getTheme(scheme, false)}>{children}</ThemeContext.Provider>;
}

/**
 * The current theme. Works without a provider too (falls back to the system
 * scheme), so an unwired screen still renders.
 */
export function useAppTheme(): AppTheme {
  const ctx = useContext(ThemeContext);
  const system = useColorScheme();
  return ctx ?? getTheme(system === 'dark' ? 'dark' : 'light', false);
}

/**
 * Raises colours one level for everything inside (Sheet and Dialog already do
 * this). In dark mode surfaces become lighter grays; light mode is unchanged.
 */
export function ElevatedScope({ children }: { children: ReactNode }) {
  const theme = useAppTheme();
  if (theme.elevated) return <>{children}</>;
  return <ThemeContext.Provider value={getTheme(theme.scheme, true)}>{children}</ThemeContext.Provider>;
}

/**
 * Themed StyleSheet factory, cached per theme object:
 *
 *   const useStyles = makeStyles((t) => ({ title: { color: t.colors.textPrimary } }));
 *   function Foo() { const styles = useStyles(); … }
 */
export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (theme: AppTheme) => T & StyleSheet.NamedStyles<any>
): () => T {
  const cache = new WeakMap<AppTheme, T>();
  return function useStyles(): T {
    const theme = useAppTheme();
    let styles = cache.get(theme);
    if (!styles) {
      styles = StyleSheet.create(factory(theme)) as T;
      cache.set(theme, styles);
    }
    return styles;
  };
}
