import React, { useState } from 'react';
import { ActivityIndicator, Insets, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { continuousCorners, hitSlopFor, radius, space, typography, useAppTheme } from '../theme';
import { Icon, IconColor, IconName, resolveIconColor } from './Icon';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'plain';
export type ButtonSize = 'small' | 'medium' | 'large';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  /** primary = filled (one per view), secondary = tinted, plain = text only. Default 'primary'. */
  variant?: ButtonVariant;
  /** Recolours any variant in red. Use for irreversible actions. */
  destructive?: boolean;
  /** small 34pt (touch area still 44), medium 44pt, large 50pt. Default 'medium'. */
  size?: ButtonSize;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

const HEIGHT: Record<ButtonSize, number> = { small: 34, medium: 44, large: 50 };
const PAD: Record<ButtonSize, number> = { small: space.md, medium: space.lg, large: space.xl };

export function Button({
  title,
  onPress,
  variant = 'primary',
  destructive = false,
  size = 'medium',
  icon,
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const theme = useAppTheme();
  const c = theme.colors;
  const [hovered, setHovered] = useState(false);
  const inactive = disabled || loading;

  let background = 'transparent';
  let label = destructive ? c.destructive : c.accent;
  if (variant === 'primary') {
    background = destructive ? c.destructiveFill : c.accentFill;
    label = destructive ? c.onDestructive : c.onAccent;
  } else if (variant === 'secondary') {
    background = destructive ? c.destructiveTint : c.accentTint;
  }
  if (disabled) {
    background = variant === 'plain' ? 'transparent' : c.fillDisabled;
    label = c.textTertiary;
  }

  const textStyle = size === 'small' ? typography.subhead : typography.body;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      hitSlop={size === 'small' ? hitSlopFor(HEIGHT.small) : undefined}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      aria-disabled={inactive}
      aria-busy={loading}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: HEIGHT[size],
          paddingHorizontal: PAD[size],
          borderRadius: size === 'small' ? radius.sm : radius.md,
          backgroundColor: background,
          opacity: pressed ? (variant === 'plain' ? 0.4 : 0.75) : 1,
        },
        hovered && !inactive && variant === 'plain' && { backgroundColor: c.fillHover },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={label} style={styles.leading} />
      ) : icon ? (
        <Icon name={icon} size={size === 'small' ? 17 : 20} color={label} style={styles.leading} />
      ) : null}
      <Text
        variant={size === 'small' ? 'subhead' : 'body'}
        weight="semibold"
        color="inherit"
        numberOfLines={1}
        maxFontSizeMultiplier={1.6}
        style={[{ color: label, lineHeight: textStyle.lineHeight }, styles.label]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export type IconButtonVariant = 'plain' | 'tinted' | 'filled';

export interface IconButtonProps {
  icon: IconName;
  /** Required: icon-only controls need a spoken name. */
  accessibilityLabel: string;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Default 'plain'. tinted = soft circle, filled = solid accent circle. */
  variant?: IconButtonVariant;
  /** Default 'medium' (44pt box, 22pt glyph). small = 32pt box (+hit slop), large = 48pt. */
  size?: 'small' | 'medium' | 'large';
  /** Glyph colour for plain / tinted. Default 'accent'. */
  color?: IconColor;
  /** Toggle state (e.g. list/grid). Shows a tinted background. */
  selected?: boolean;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  hitSlop?: Insets;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const ICON_BOX = {
  plain: { small: 32, medium: 44, large: 48 },
  round: { small: 28, medium: 34, large: 44 },
} as const;
const GLYPH = { small: 18, medium: 22, large: 26 } as const;

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  onLongPress,
  variant = 'plain',
  size = 'medium',
  color = 'accent',
  selected = false,
  disabled = false,
  loading = false,
  accessibilityHint,
  hitSlop,
  style,
  testID,
}: IconButtonProps) {
  const theme = useAppTheme();
  const c = theme.colors;
  const [hovered, setHovered] = useState(false);
  const round = variant !== 'plain';
  const box = round ? ICON_BOX.round[size] : ICON_BOX.plain[size];
  const inactive = disabled || loading;

  let glyph = resolveIconColor(theme, color);
  let background = 'transparent';
  if (variant === 'tinted') background = color === 'destructive' ? c.destructiveTint : c.accentTint;
  if (variant === 'filled') {
    background = color === 'destructive' ? c.destructiveFill : c.accentFill;
    glyph = c.onAccent;
  }
  if (selected && variant === 'plain') background = c.fillSelected;
  if (disabled) {
    glyph = c.textTertiary;
    if (variant !== 'plain') background = c.fillDisabled;
  }

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={inactive}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      hitSlop={hitSlop ?? hitSlopFor(box)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      aria-disabled={inactive}
      aria-selected={selected || undefined}
      aria-busy={loading}
      testID={testID}
      style={({ pressed }) => [
        styles.iconBase,
        {
          width: box,
          height: box,
          borderRadius: round || selected ? box / 2 : radius.md,
          backgroundColor: background,
          opacity: pressed ? 0.5 : 1,
        },
        hovered && !inactive && background === 'transparent' && { backgroundColor: c.fillHover },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={glyph} />
      ) : (
        <Icon name={icon} size={GLYPH[size]} color={glyph} />
      )}
    </Pressable>
  );
}

export interface HeaderButtonProps {
  title: string;
  onPress?: () => void;
  /** Semibold, for the confirming action ("Done", "Save", "Add"). */
  emphasized?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

/** Text button for headers and sheet headers ("Cancel", "Done", "Select"). */
export function HeaderButton({
  title,
  onPress,
  emphasized = false,
  destructive = false,
  disabled = false,
  loading = false,
  accessibilityLabel,
  testID,
}: HeaderButtonProps) {
  const theme = useAppTheme();
  const color = disabled ? theme.colors.textTertiary : destructive ? theme.colors.destructive : theme.colors.accent;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      aria-disabled={disabled || loading}
      aria-busy={loading}
      testID={testID}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      style={({ pressed }) => [styles.headerButton, { opacity: pressed ? 0.4 : 1 }]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Text
          variant="body"
          weight={emphasized ? 'semibold' : 'regular'}
          color="inherit"
          numberOfLines={1}
          maxFontSizeMultiplier={1.4}
          style={{ color }}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    // A long label truncates instead of overflowing a centred column.
    maxWidth: '100%',
    ...continuousCorners,
  },
  leading: {
    marginRight: space.sm - 2,
  },
  label: {
    flexShrink: 1,
    textAlign: 'center',
  },
  iconBase: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButton: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
