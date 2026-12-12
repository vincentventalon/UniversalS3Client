import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput } from 'react-native';
import { webNoOutline } from '../../theme';
import { fonts, space, typography, useAppTheme, useScreenLayout } from '../../ui';

export interface RawEditorProps {
  value: string;
  onChangeText: (text: string) => void;
  accessibilityLabel: string;
}

/** Full-screen monospaced plain-text editor (edit mode of the text, JSON and YAML viewers). */
export function RawEditor({ value, onChangeText, accessibilityLabel }: RawEditorProps) {
  const theme = useAppTheme();
  const { bottomInset } = useScreenLayout();
  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        textAlignVertical="top"
        scrollEnabled
        accessibilityLabel={accessibilityLabel}
        selectionColor={theme.colors.accent}
        cursorColor={theme.colors.accent}
        keyboardAppearance={theme.isDark ? 'dark' : 'light'}
        style={[
          styles.input,
          webNoOutline,
          {
            color: theme.colors.textPrimary,
            backgroundColor: theme.colors.bgBase,
            fontFamily: fonts.mono,
            fontSize: typography.footnote.fontSize,
            lineHeight: typography.footnote.lineHeight,
            paddingBottom: bottomInset + space.xxl,
          },
        ]}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  input: {
    flex: 1,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
  },
});
