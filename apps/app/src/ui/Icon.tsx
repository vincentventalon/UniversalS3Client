import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, { ComponentProps } from 'react';
import { StyleProp, StyleSheet, TextStyle, View, ViewStyle } from 'react-native';
import { AppTheme, continuousCorners, radius, useAppTheme } from '../theme';

/** Any MaterialCommunityIcons glyph name (type-checked). Browse: https://pictogrammers.com/library/mdi/ */
export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type IconColor =
  'primary' | 'secondary' | 'tertiary' | 'accent' | 'destructive' | 'success' | 'warning' | 'onAccent' | 'inverse';

/** Tone shared by IconTile, Badge, Banner… */
export type Tone = 'accent' | 'neutral' | 'destructive' | 'success' | 'warning';

export function resolveIconColor(theme: AppTheme, color: IconColor | (string & {})): string {
  const c = theme.colors;
  switch (color) {
    case 'primary':
      return c.textPrimary;
    case 'secondary':
      return c.textSecondary;
    case 'tertiary':
      return c.textTertiary;
    case 'accent':
      return c.accent;
    case 'destructive':
      return c.destructive;
    case 'success':
      return c.success;
    case 'warning':
      return c.warning;
    case 'onAccent':
      return c.onAccent;
    case 'inverse':
      return c.inverseText;
    default:
      // A value read from the theme (e.g. theme.colors.fileKind.image.fg).
      return color;
  }
}

export function toneColors(theme: AppTheme, tone: Tone): { fg: string; bg: string } {
  const c = theme.colors;
  switch (tone) {
    case 'destructive':
      return { fg: c.destructive, bg: c.destructiveTint };
    case 'success':
      return { fg: c.success, bg: c.successTint };
    case 'warning':
      return { fg: c.warning, bg: c.warningTint };
    case 'neutral':
      return { fg: c.textSecondary, bg: c.fillSecondary };
    case 'accent':
    default:
      return { fg: c.accent, bg: c.accentTint };
  }
}

export interface IconProps {
  name: IconName;
  /** Glyph size in pt. Default 22. */
  size?: number;
  /** Semantic colour, or a colour read from the theme. Default 'primary'. */
  color?: IconColor | (string & {});
  style?: StyleProp<TextStyle>;
  /** Only for meaningful standalone icons. Without it the icon is hidden from screen readers. */
  accessibilityLabel?: string;
  testID?: string;
}

export function Icon({ name, size = 22, color = 'primary', style, accessibilityLabel, testID }: IconProps) {
  const theme = useAppTheme();
  const decorative = !accessibilityLabel;
  return (
    <MaterialCommunityIcons
      name={name}
      size={size}
      color={resolveIconColor(theme, color)}
      style={style}
      testID={testID}
      allowFontScaling={false}
      accessible={!decorative}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={decorative ? undefined : 'image'}
      aria-hidden={decorative}
    />
  );
}

export interface IconTileProps {
  icon: IconName;
  /** Default 'accent'. */
  tone?: Tone;
  /** Explicit colours from the theme (overrides tone), e.g. theme.colors.fileKind.video. */
  colors?: { fg: string; bg: string };
  /** Tile side in pt. Default 30 (Row leading size). */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** Rounded square with a soft tint and a coloured glyph (Settings-style leading icon). */
export function IconTile({ icon, tone = 'accent', colors, size = 30, style }: IconTileProps) {
  const theme = useAppTheme();
  const pair = colors ?? toneColors(theme, tone);
  const corner = size <= 32 ? radius.sm - 1 : Math.round(size * 0.24);
  return (
    <View
      style={[styles.tile, { width: size, height: size, borderRadius: corner, backgroundColor: pair.bg }, style]}
      aria-hidden
    >
      <Icon name={icon} size={Math.round(size * (size <= 48 ? 0.6 : 0.45))} color={pair.fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    ...continuousCorners,
  },
});
