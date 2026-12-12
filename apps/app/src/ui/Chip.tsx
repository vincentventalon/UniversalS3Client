import React from 'react';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { continuousCorners, hitSlopFor, radius, space, useAppTheme } from '../theme';
import { Icon, IconName, toneColors, Tone } from './Icon';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  icon?: IconName;
  /** Toggled filter / current choice. */
  selected?: boolean;
  onPress?: () => void;
  /** Shows a remove (×) button. */
  onRemove?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Capsule for filters, quick choices and removable tokens. 32pt tall, 44pt touch area. Lay chips out in a row (flexDirection 'row', flexWrap 'wrap', gap space.sm). */
export function Chip({ label, icon, selected = false, onPress, onRemove, disabled = false, style, testID }: ChipProps) {
  const theme = useAppTheme();
  const c = theme.colors;
  const fg = disabled ? c.textTertiary : selected ? c.accent : c.textPrimary;
  const content = (
    <>
      {icon ? <Icon name={icon} size={16} color={fg} style={{ marginRight: space.xs }} /> : null}
      <Text
        variant="subhead"
        weight="medium"
        color="inherit"
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={{ color: fg }}
      >
        {label}
      </Text>
      {onRemove ? (
        <Pressable
          onPress={onRemove}
          disabled={disabled}
          hitSlop={hitSlopFor(18)}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${label}`}
          style={{ marginLeft: space.xs, marginRight: -space.xxs }}
        >
          <Icon name="close-circle" size={18} color={selected ? c.accent : c.textTertiary} />
        </Pressable>
      ) : null}
    </>
  );
  const base: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: selected ? c.accentTint : c.fillSecondary,
    ...continuousCorners,
  };
  if (!onPress) {
    return (
      <View style={[base, style]} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlopFor(32)}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-selected={selected || undefined}
      aria-disabled={disabled}
      testID={testID}
      style={({ pressed }) => [base, { opacity: pressed ? 0.6 : 1 }, style]}
    >
      {content}
    </Pressable>
  );
}

export interface BadgeProps {
  /** Text or a number (counts above 99 show "99+"). */
  label: string | number;
  /** Default 'neutral'. */
  tone?: Tone;
  /** Solid fill (accent / destructive only): unread counts, selection count. */
  filled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Small non-interactive pill: counts, region tags, "Read-only". */
export function Badge({ label, tone = 'neutral', filled = false, style }: BadgeProps) {
  const theme = useAppTheme();
  const c = theme.colors;
  const text = typeof label === 'number' && label > 99 ? '99+' : String(label);
  let fg: string;
  let bg: string;
  if (filled && (tone === 'accent' || tone === 'destructive')) {
    fg = tone === 'accent' ? c.onAccent : c.onDestructive;
    bg = tone === 'accent' ? c.accentFill : c.destructiveFill;
  } else {
    const pair = toneColors(theme, tone);
    fg = pair.fg;
    bg = pair.bg;
  }
  return (
    <View
      style={[
        {
          minWidth: 20,
          minHeight: 20,
          paddingHorizontal: space.sm - 2,
          borderRadius: radius.pill,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      <Text
        variant="caption1"
        weight="semibold"
        color="inherit"
        tabular
        maxFontSizeMultiplier={1.3}
        style={{ color: fg }}
      >
        {text}
      </Text>
    </View>
  );
}
