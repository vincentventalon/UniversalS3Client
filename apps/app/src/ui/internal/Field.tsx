import React from 'react';
import { View } from 'react-native';
import { continuousCorners, layout, makeStyles, radius, space } from '../../theme';
import { Icon } from '../Icon';
import { Text } from '../Text';

/** Shared chrome for TextField and SelectField: label, box, helper / error line. */
export const useFieldStyles = makeStyles((t) => ({
  container: {
    marginBottom: space.lg,
  },
  label: {
    marginBottom: space.xs + 2,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.minTouchTarget,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    paddingLeft: space.md,
    paddingRight: space.xs,
    ...continuousCorners,
  },
  boxFocused: {
    borderColor: t.colors.accent,
  },
  boxError: {
    borderColor: t.colors.destructive,
  },
  boxDisabled: {
    backgroundColor: t.colors.fillDisabled,
  },
  message: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: space.xs + 2,
    paddingHorizontal: space.xxs,
  },
  messageIcon: {
    marginRight: space.xs,
    marginTop: 1,
  },
  messageText: {
    flex: 1,
  },
}));

export function FieldLabel({ label, nativeID }: { label?: string; nativeID?: string }) {
  const s = useFieldStyles();
  if (!label) return null;
  return (
    <Text variant="subhead" weight="medium" color="secondary" style={s.label} nativeID={nativeID}>
      {label}
    </Text>
  );
}

export function FieldMessage({ error, helper }: { error?: string | null; helper?: string }) {
  const s = useFieldStyles();
  if (error) {
    return (
      <View style={s.message} aria-live="polite">
        <Icon name="alert-circle" size={15} color="destructive" style={s.messageIcon} />
        <Text variant="footnote" color="destructive" style={s.messageText} accessibilityRole="alert">
          {error}
        </Text>
      </View>
    );
  }
  if (helper) {
    return (
      <View style={s.message}>
        <Text variant="footnote" color="secondary" style={s.messageText}>
          {helper}
        </Text>
      </View>
    );
  }
  return null;
}
