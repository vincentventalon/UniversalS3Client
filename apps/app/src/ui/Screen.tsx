import React, { ReactElement, ReactNode, Ref, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControlProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { space, useAppTheme } from '../theme';
import { useInsets } from './internal/insets';
import { computeLayout, ContentWidth, ScreenLayoutContext } from './layout';
import { useToastObstruction } from './Toast';

export interface ScreenProps {
  children: ReactNode;
  /** A <Header>. Rendered under the status bar, full-bleed. */
  header?: ReactNode;
  /** Full-bleed strip under the header (e.g. <OfflineBanner>). */
  banner?: ReactNode;
  /** Sticky bottom content: <Toolbar> or <FooterBar>. They own the home-indicator inset. */
  footer?: ReactNode;
  /** 'grouped' (default) for inset-grouped screens, 'base' for plain lists and viewers. */
  background?: 'grouped' | 'base';
  /** Wrap children in a ScrollView (forms, settings, details). Leave false for FlatList screens. */
  scroll?: boolean;
  /** Max column width: 'readable' (720, default), 'wide' (1180, grids), 'full'. */
  width?: ContentWidth;
  /** Horizontal gutter around children (default true). Set false for full-bleed plain lists. */
  padded?: boolean;
  /** Only with `scroll`. */
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Only with `scroll`. */
  scrollRef?: Ref<ScrollView>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Screen scaffold: background, safe areas (top / left / right, and bottom for
 * scroll content), centred max-width column, keyboard handling.
 * For FlatList screens, read `useScreenLayout().bottomInset` to pad the list end.
 */
export function Screen({
  children,
  header,
  banner,
  footer,
  background = 'grouped',
  scroll = false,
  width = 'readable',
  padded = true,
  refreshControl,
  scrollRef,
  contentContainerStyle,
  testID,
}: ScreenProps) {
  const theme = useAppTheme();
  const insets = useInsets();
  const window = useWindowDimensions();
  const hasFooter = footer != null && footer !== false;
  const layoutValue = useMemo(
    () => computeLayout(window.width, window.height, insets, width, padded, hasFooter),
    [window.width, window.height, insets, width, padded, hasFooter]
  );

  const column: ViewStyle = {
    width: '100%',
    maxWidth: Number.isFinite(layoutValue.maxWidth) ? layoutValue.maxWidth : undefined,
    alignSelf: 'center',
    paddingHorizontal: padded ? layoutValue.gutter : 0,
  };

  const content = scroll ? (
    <ScrollView
      ref={scrollRef}
      style={styles.fill}
      contentContainerStyle={[
        column,
        { paddingTop: space.lg, paddingBottom: layoutValue.bottomInset + space.xxl },
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      automaticallyAdjustKeyboardInsets={!hasFooter}
      contentInsetAdjustmentBehavior="never"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, column, contentContainerStyle]}>{children}</View>
  );

  return (
    <ScreenLayoutContext.Provider value={layoutValue}>
      <View
        testID={testID}
        style={[
          styles.fill,
          {
            backgroundColor: background === 'base' ? theme.colors.bgBase : theme.colors.bgGrouped,
            paddingTop: insets.top,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
      >
        {header}
        {banner}
        {hasFooter ? (
          <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {content}
            <FooterSlot>{footer}</FooterSlot>
          </KeyboardAvoidingView>
        ) : (
          content
        )}
      </View>
    </ScreenLayoutContext.Provider>
  );
}

/** Reports the footer height so toasts float above it. */
function FooterSlot({ children }: { children: ReactNode }) {
  const [height, setHeight] = useState(0);
  useToastObstruction(height);
  return <View onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))}>{children}</View>;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
