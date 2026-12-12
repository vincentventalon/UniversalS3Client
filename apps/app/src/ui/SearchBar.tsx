import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { continuousCorners, radius, space, typography, useAppTheme, webNoOutline } from '../theme';
import { IconButton } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  /** Default 'Search'. */
  placeholder?: string;
  onSubmit?: () => void;
  /** Shows a "Cancel" button while focused; pressing it clears, blurs and calls this. */
  onCancel?: () => void;
  autoFocus?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** iOS-style search field (filled, 36pt, magnifier, clear button, optional Cancel). */
export const SearchBar = forwardRef<TextInput, SearchBarProps>(function SearchBar(
  { value, onChangeText, placeholder = 'Search', onSubmit, onCancel, autoFocus, accessibilityLabel, style, testID },
  ref
) {
  const theme = useAppTheme();
  const [focused, setFocused] = useState(false);
  const innerRef = useRef<TextInput>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    []
  );
  const setRefs = (node: TextInput | null) => {
    innerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <View style={[styles.row, style]} testID={testID}>
      <Pressable
        style={[styles.field, { backgroundColor: theme.colors.fillSecondary }]}
        onPress={() => innerRef.current?.focus()}
        accessible={false}
      >
        <Icon name="magnify" size={20} color="secondary" style={styles.icon} />
        <TextInput
          ref={setRefs}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textSecondary}
          selectionColor={theme.colors.accent}
          cursorColor={theme.colors.accent}
          autoFocus={autoFocus}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          enterKeyHint="search"
          onSubmitEditing={onSubmit}
          onFocus={() => {
            if (blurTimer.current) clearTimeout(blurTimer.current);
            setFocused(true);
          }}
          onBlur={() => {
            // Delay so a click on "Cancel" (which blurs first on web) still lands.
            blurTimer.current = setTimeout(() => setFocused(false), 200);
          }}
          accessibilityLabel={accessibilityLabel ?? placeholder}
          style={[styles.input, { color: theme.colors.textPrimary }]}
        />
        {value.length > 0 ? (
          <IconButton
            icon="close-circle"
            size="small"
            color="tertiary"
            accessibilityLabel="Clear search"
            onPress={() => onChangeText('')}
          />
        ) : null}
      </Pressable>
      {onCancel && focused ? (
        <Pressable
          onPress={() => {
            onChangeText('');
            innerRef.current?.blur();
            onCancel();
          }}
          accessibilityRole="button"
          accessibilityLabel="Cancel search"
          style={({ pressed }) => [styles.cancel, { opacity: pressed ? 0.4 : 1 }]}
        >
          <Text variant="body" color="accent" maxFontSizeMultiplier={1.4}>
            Cancel
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 36,
    borderRadius: radius.md,
    paddingLeft: space.sm,
    ...continuousCorners,
  },
  icon: {
    marginRight: space.xs,
  },
  input: {
    flex: 1,
    fontSize: typography.body.fontSize,
    paddingVertical: space.xs + 2,
    ...webNoOutline,
  },
  cancel: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: space.md,
  },
});
