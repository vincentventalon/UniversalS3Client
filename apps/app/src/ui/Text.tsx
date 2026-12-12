import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { fontWeights, fonts, FontWeightName, makeStyles, typography, TypographyVariant } from '../theme';

export type TextColor =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'accent'
  | 'destructive'
  | 'success'
  | 'warning'
  | 'onAccent'
  | 'inverse'
  | 'inverseSecondary'
  | 'inherit';

export interface TextProps extends RNTextProps {
  /** iOS text style. Default 'body'. */
  variant?: TypographyVariant;
  /** Semantic colour. Default 'primary'. 'inherit' leaves colour to a parent Text. */
  color?: TextColor;
  weight?: FontWeightName;
  align?: 'left' | 'center' | 'right';
  /** Monospaced family (paths, keys, code), keeps the variant's size. */
  mono?: boolean;
  /** Tabular figures, for sizes, counts and percentages that update. */
  tabular?: boolean;
}

const variantStyles = StyleSheet.create(typography);

const staticStyles = StyleSheet.create({
  mono: { fontFamily: fonts.mono },
  tabular: { fontVariant: ['tabular-nums'] },
  left: { textAlign: 'left' },
  center: { textAlign: 'center' },
  right: { textAlign: 'right' },
  regular: { fontWeight: fontWeights.regular },
  medium: { fontWeight: fontWeights.medium },
  semibold: { fontWeight: fontWeights.semibold },
  bold: { fontWeight: fontWeights.bold },
});

const useColorStyles = makeStyles((t) => ({
  primary: { color: t.colors.textPrimary },
  secondary: { color: t.colors.textSecondary },
  tertiary: { color: t.colors.textTertiary },
  accent: { color: t.colors.accent },
  destructive: { color: t.colors.destructive },
  success: { color: t.colors.success },
  warning: { color: t.colors.warning },
  onAccent: { color: t.colors.onAccent },
  inverse: { color: t.colors.inverseText },
  inverseSecondary: { color: t.colors.inverseTextSecondary },
}));

/**
 * The only text component screens should use. Themed, Dynamic Type friendly
 * (font scaling stays on; pass maxFontSizeMultiplier for tight chrome only).
 */
export function Text({ variant = 'body', color = 'primary', weight, align, mono, tabular, style, ...rest }: TextProps) {
  const colors = useColorStyles();
  return (
    <RNText
      style={[
        variantStyles[variant],
        color !== 'inherit' && colors[color],
        weight && staticStyles[weight],
        align && staticStyles[align],
        mono && staticStyles.mono,
        tabular && staticStyles.tabular,
        style,
      ]}
      {...rest}
    />
  );
}
