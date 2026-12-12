import React from 'react';
import { Platform, Pressable, Switch as RNSwitch, StyleProp, View, ViewStyle } from 'react-native';
import { continuousCorners, makeStyles, radius, space, useAppTheme } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

// ---------------------------------------------------------------------------
// SegmentedControl
// ---------------------------------------------------------------------------

export interface SegmentOption<T extends string> {
  value: T;
  label?: string;
  icon?: IconName;
  /** Required for icon-only segments. */
  accessibilityLabel?: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** iOS segmented control: 2–5 mutually exclusive options (list / grid, sort order…). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  style,
  testID,
}: SegmentedControlProps<T>) {
  const s = useSegmentStyles();
  return (
    <View style={[s.track, disabled && s.disabled, style]} accessibilityRole="tablist" testID={testID}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => !selected && onChange(option.value)}
            disabled={disabled}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="tab"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            aria-selected={selected}
            aria-disabled={disabled}
            style={({ pressed }) => [s.segment, selected && s.selected, pressed && !selected && s.pressed]}
          >
            {option.icon ? <Icon name={option.icon} size={18} color={selected ? 'primary' : 'secondary'} /> : null}
            {option.label ? (
              <Text
                variant="footnote"
                weight={selected ? 'semibold' : 'medium'}
                color={selected ? 'primary' : 'secondary'}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                style={option.icon ? s.labelWithIcon : undefined}
              >
                {option.label}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const useSegmentStyles = makeStyles((t) => ({
  track: {
    flexDirection: 'row',
    backgroundColor: t.colors.fillSecondary,
    borderRadius: radius.sm + 1,
    padding: 2,
    minHeight: 32,
    ...continuousCorners,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm - 1,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    ...continuousCorners,
  },
  selected: {
    backgroundColor: t.colors.segmentThumb,
    shadowColor: t.colors.shadow,
    shadowOpacity: t.isDark ? 0 : 0.12,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.45,
  },
  labelWithIcon: {
    marginLeft: space.xs,
  },
}));

// ---------------------------------------------------------------------------
// Switch
// ---------------------------------------------------------------------------

export interface SwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  /** Required when the switch is not inside a Row that already names it. */
  accessibilityLabel?: string;
  testID?: string;
}

/** Themed switch (accent when on). Put it in a Row's `trailing`. */
export function Switch({ value, onValueChange, disabled, accessibilityLabel, testID }: SwitchProps) {
  const theme = useAppTheme();
  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: theme.colors.fillSecondary, true: theme.colors.accentFill }}
      thumbColor={theme.colors.switchThumb}
      ios_backgroundColor={theme.colors.fillSecondary}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      // react-native-web colours the "on" thumb separately (default teal).
      {...(Platform.OS === 'web' ? ({ activeThumbColor: theme.colors.switchThumb } as object) : null)}
    />
  );
}
