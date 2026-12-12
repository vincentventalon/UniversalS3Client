import React, { forwardRef, ReactNode, useState } from 'react';
import { StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { fonts, layout, space, typography, useAppTheme, webNoOutline } from '../theme';
import { IconButton } from './Button';
import { Icon, IconName } from './Icon';
import { FieldLabel, FieldMessage, useFieldStyles } from './internal/Field';

export interface TextFieldProps extends Omit<
  TextInputProps,
  'style' | 'editable' | 'secureTextEntry' | 'placeholderTextColor' | 'onChangeText'
> {
  value: string;
  onChangeText: (text: string) => void;
  /** Label above the field. Also its accessibility label. */
  label?: string;
  /** Help line under the field (hidden while an error shows). */
  helper?: string;
  /** Error line under the field; also turns the outline red. Falsy = no error. */
  error?: string | null;
  /** Secure entry with a show / hide toggle (secrets, passwords). */
  secure?: boolean;
  /** Clear button when the field has text. */
  clearable?: boolean;
  leadingIcon?: IconName;
  /** Extra trailing node (e.g. a small "Paste" button). */
  trailing?: ReactNode;
  /** Monospaced input: keys, endpoints, IDs. */
  mono?: boolean;
  disabled?: boolean;
  /** Outer container style (margins). The field has marginBottom 16 by default. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Text input with label, helper and error. Forwards its ref to the TextInput
 * (`ref.current?.focus()` to chain fields with `onSubmitEditing`).
 */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  {
    value,
    onChangeText,
    label,
    helper,
    error,
    secure = false,
    clearable = false,
    leadingIcon,
    trailing,
    mono = false,
    disabled = false,
    multiline,
    style,
    onFocus,
    onBlur,
    accessibilityLabel,
    accessibilityHint,
    autoCapitalize,
    autoCorrect,
    ...inputProps
  },
  ref
) {
  const theme = useAppTheme();
  const s = useFieldStyles();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const showClear = clearable && !disabled && value.length > 0;

  return (
    <View style={[s.container, style]}>
      <FieldLabel label={label} />
      <View
        style={[
          s.box,
          multiline && styles.multilineBox,
          focused && s.boxFocused,
          !!error && s.boxError,
          disabled && s.boxDisabled,
        ]}
      >
        {leadingIcon ? <Icon name={leadingIcon} size={20} color="tertiary" style={styles.leading} /> : null}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          editable={!disabled}
          multiline={multiline}
          secureTextEntry={secure && !revealed}
          autoCapitalize={autoCapitalize ?? (secure || mono ? 'none' : undefined)}
          autoCorrect={autoCorrect ?? (secure || mono ? false : undefined)}
          placeholderTextColor={theme.colors.textTertiary}
          selectionColor={theme.colors.accent}
          cursorColor={theme.colors.accent}
          accessibilityLabel={accessibilityLabel ?? label ?? inputProps.placeholder}
          accessibilityHint={accessibilityHint ?? error ?? helper}
          aria-disabled={disabled}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            { color: disabled ? theme.colors.textSecondary : theme.colors.textPrimary },
            mono && styles.mono,
            multiline && styles.multilineInput,
          ]}
          {...inputProps}
        />
        {showClear ? (
          <IconButton
            icon="close-circle"
            size="small"
            color="tertiary"
            accessibilityLabel="Clear text"
            onPress={() => onChangeText('')}
          />
        ) : null}
        {secure ? (
          <IconButton
            icon={revealed ? 'eye-off-outline' : 'eye-outline'}
            size="small"
            color="secondary"
            accessibilityLabel={revealed ? 'Hide' : 'Show'}
            accessibilityHint={label ? `${revealed ? 'Hides' : 'Shows'} ${label}` : undefined}
            onPress={() => setRevealed((v) => !v)}
          />
        ) : null}
        {trailing}
      </View>
      <FieldMessage error={error} helper={helper} />
    </View>
  );
});

const styles = StyleSheet.create({
  leading: {
    marginRight: space.sm,
  },
  input: {
    flex: 1,
    fontSize: typography.body.fontSize,
    paddingVertical: space.sm + 2,
    paddingRight: space.sm,
    minHeight: layout.minTouchTarget - 2,
    ...webNoOutline,
  },
  mono: {
    fontFamily: fonts.mono,
    fontSize: typography.subhead.fontSize,
  },
  multilineBox: {
    alignItems: 'flex-start',
  },
  multilineInput: {
    minHeight: 96,
    textAlignVertical: 'top',
    paddingTop: space.sm + 2,
  },
});
