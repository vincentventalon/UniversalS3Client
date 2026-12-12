import React, { ReactNode } from 'react';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { layout, makeStyles, space, useAppTheme } from '../theme';
import { Icon, IconName } from './Icon';
import { useInsets } from './internal/insets';
import { useScreenLayout } from './layout';
import { Text } from './Text';

export interface ToolbarAction {
  icon: IconName;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
  key?: string;
}

export interface ToolbarProps {
  /** 2–5 actions, evenly spaced (icon over a short label). */
  actions: ToolbarAction[];
  testID?: string;
}

/**
 * Bottom toolbar for contextual actions (multi-select: Copy, Download, Delete).
 * Use as `<Screen footer={<Toolbar … />}>`; it owns the home-indicator inset.
 */
export function Toolbar({ actions, testID }: ToolbarProps) {
  const theme = useAppTheme();
  const s = useBarStyles();
  const insets = useInsets();
  const { maxWidth } = useScreenLayout();
  return (
    <View style={[s.bar, { paddingBottom: insets.bottom }]} testID={testID}>
      <View style={[s.row, { maxWidth: Number.isFinite(maxWidth) ? maxWidth : undefined }]}>
        {actions.map((a, i) => {
          const color = a.disabled
            ? theme.colors.textTertiary
            : a.destructive
              ? theme.colors.destructive
              : theme.colors.accent;
          return (
            <Pressable
              key={a.key ?? `${i}-${a.label}`}
              onPress={a.onPress}
              disabled={a.disabled}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              aria-disabled={a.disabled}
              style={({ pressed }) => [s.item, { opacity: pressed ? 0.4 : 1 }]}
            >
              <Icon name={a.icon} size={24} color={color} />
              <Text
                variant="caption2"
                weight="medium"
                color="inherit"
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                style={{ color, marginTop: 2 }}
              >
                {a.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Sticky bottom area for a primary action (e.g. a form's "Add Connection").
 * Use as `<Screen footer={<FooterBar>…</FooterBar>}>`.
 */
export function FooterBar({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useBarStyles();
  const insets = useInsets();
  const { maxWidth, gutter } = useScreenLayout();
  return (
    <View style={[s.bar, { paddingBottom: insets.bottom + space.sm }]}>
      <View
        style={[
          s.footerColumn,
          { maxWidth: Number.isFinite(maxWidth) ? maxWidth : undefined, paddingHorizontal: gutter },
          style,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const useBarStyles = makeStyles((t) => ({
  bar: {
    backgroundColor: t.colors.bgElevated,
    borderTopWidth: layout.hairline,
    borderTopColor: t.colors.separator,
  },
  row: {
    flexDirection: 'row',
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: space.xs,
  },
  item: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.xs + 2,
  },
  footerColumn: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: space.sm + 2,
  },
}));
