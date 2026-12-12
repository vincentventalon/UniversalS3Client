import { StatusBar } from 'expo-status-bar';
import React, { ReactNode, useContext, useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { initialWindowMetrics, SafeAreaInsetsContext, SafeAreaProvider } from 'react-native-safe-area-context';
import { ColorSchemePreference, createPaperTheme, ThemeProvider, useAppTheme } from '../theme';
import { DialogProvider } from './Dialog';
import { ToastProvider } from './Toast';

const FALLBACK_METRICS = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export interface UIProviderProps {
  children: ReactNode;
  /** 'system' (default) follows the OS appearance. */
  colorScheme?: ColorSchemePreference;
}

/**
 * Mount once at the app root. Provides: safe-area context (if none above),
 * theme, the matching react-native-paper theme, status bar style, toasts and
 * imperative dialogs.
 */
export function UIProvider({ children, colorScheme = 'system' }: UIProviderProps) {
  const hasSafeArea = useContext(SafeAreaInsetsContext) != null;
  const tree = (
    <ThemeProvider colorScheme={colorScheme}>
      <ThemedRoot>{children}</ThemedRoot>
    </ThemeProvider>
  );
  if (hasSafeArea) return tree;
  return <SafeAreaProvider initialMetrics={initialWindowMetrics ?? FALLBACK_METRICS}>{tree}</SafeAreaProvider>;
}

function ThemedRoot({ children }: { children: ReactNode }) {
  const theme = useAppTheme();
  const paperTheme = useMemo(() => createPaperTheme(theme), [theme]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    // Match the page behind the app (overscroll, margins) and native form controls.
    document.body.style.backgroundColor = theme.colors.bgGrouped;
    document.documentElement.style.colorScheme = theme.scheme;
  }, [theme]);

  return (
    <PaperProvider theme={paperTheme}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <ToastProvider>
        <DialogProvider>{children}</DialogProvider>
      </ToastProvider>
    </PaperProvider>
  );
}
