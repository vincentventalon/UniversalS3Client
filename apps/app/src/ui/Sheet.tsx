import React, { ReactNode, useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { continuousCorners, ElevatedScope, layout, makeStyles, radius, space, useAppTheme } from '../theme';
import { IconName } from './Icon';
import { BarLayout } from './internal/BarLayout';
import { useInsets } from './internal/insets';
import { MODAL_ORIENTATIONS, USE_NATIVE_DRIVER, useModalPresence } from './internal/motion';
import { Row, Section } from './List';
import { Text } from './Text';

export interface SheetProps {
  visible: boolean;
  /** Called on backdrop tap, swipe down, Escape (web) and Android back. Set `visible` false in it. */
  onDismiss: () => void;
  /** After the close animation, once the Modal is gone: the safe moment to open another modal. */
  onClosed?: () => void;
  title?: string;
  /** Header slots, typically <HeaderButton title="Cancel" /> and <HeaderButton title="Add" emphasized />. */
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
  /** 'auto' (default) hugs content up to ~90% height; 'large' is always tall (long lists). */
  size?: 'auto' | 'large';
  /** Wrap children in a ScrollView (default true). Pass false when children own a FlatList. */
  scrollable?: boolean;
  /** Horizontal gutter around children (default true). */
  padded?: boolean;
  /** 'grouped' (default: Sections inside) or 'base' (plain content). */
  background?: 'grouped' | 'base';
  /** Backdrop / swipe / Escape close the sheet. Default true. */
  dismissible?: boolean;
  /** Sticky bottom area (e.g. the primary button). Stays above the keyboard. */
  footer?: ReactNode;
  /** Card width on wide screens (iPad, Mac, web). Default 560. */
  maxWidth?: number;
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * Bottom sheet on compact widths, centred card on wide ones. Built on RN Modal
 * (works on web). Content is rendered with elevated colours.
 */
export function Sheet(props: SheetProps) {
  const { visible, onClosed, dismissible = true, onDismiss } = props;
  const presence = useModalPresence(visible, { enterDuration: 320, exitDuration: 240, onClosed });
  return (
    <Modal
      visible={presence.mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      supportedOrientations={MODAL_ORIENTATIONS}
      onRequestClose={() => {
        if (dismissible) onDismiss();
      }}
      onDismiss={presence.onModalDismiss}
    >
      <ElevatedScope>
        <SheetBody {...props} progress={presence.progress} />
      </ElevatedScope>
    </Modal>
  );
}

function SheetBody({
  visible,
  onDismiss,
  title,
  headerLeft,
  headerRight,
  children,
  size = 'auto',
  scrollable = true,
  padded = true,
  background = 'grouped',
  dismissible = true,
  footer,
  maxWidth = layout.sheetMaxWidth,
  accessibilityLabel,
  testID,
  progress,
}: SheetProps & { progress: Animated.Value }) {
  const theme = useAppTheme();
  const s = useSheetStyles();
  const insets = useInsets();
  const { width: ww, height: wh } = useWindowDimensions();
  const isWide = ww >= layout.wideBreakpoint;
  const gutter = isWide ? layout.gutterWide : layout.gutterCompact;
  const drag = useRef(new Animated.Value(0)).current;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (visible) drag.setValue(0);
  }, [visible, drag]);
  useEffect(() => () => drag.stopAnimation(), [drag]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (dismissible && (g.dy > 120 || g.vy > 1)) {
            onDismissRef.current();
          } else {
            Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: USE_NATIVE_DRIVER }).start();
          }
        },
        onPanResponderTerminate: () =>
          Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: USE_NATIVE_DRIVER }).start(),
      }),
    [drag, dismissible]
  );

  const hasHeader = !!(title || headerLeft || headerRight);
  const maxHeight = isWide ? Math.round(wh * 0.85) : wh - insets.top - space.sm;
  const translateY = isWide
    ? progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] })
    : Animated.add(progress.interpolate({ inputRange: [0, 1], outputRange: [wh, 0] }), drag);

  const frame = isWide
    ? {
        width: Math.min(maxWidth, ww - space.xxl * 2),
        borderRadius: radius.xl,
        opacity: progress,
      }
    : {
        width: '100%' as const,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
      };

  const bottomPad = isWide ? 0 : insets.bottom;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay, opacity: progress }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissible ? onDismiss : undefined}
          accessible={dismissible}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[s.positioner, { justifyContent: isWide ? 'center' : 'flex-end', paddingTop: insets.top }]}
      >
        <Animated.View
          testID={testID}
          aria-modal
          accessibilityLabel={accessibilityLabel ?? title}
          style={[
            s.sheet,
            frame,
            {
              maxHeight,
              height: size === 'large' ? maxHeight : undefined,
              backgroundColor: background === 'base' ? theme.colors.bgBase : theme.colors.bgGrouped,
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...(isWide ? {} : pan.panHandlers)}>
            {!isWide ? (
              <View style={s.grabberZone}>
                <View style={s.grabber} />
              </View>
            ) : null}
            {hasHeader ? (
              <BarLayout left={headerLeft} right={headerRight} title={title} minHeight={isWide ? 56 : 48} />
            ) : isWide ? (
              <View style={{ height: space.lg }} />
            ) : null}
          </View>
          {scrollable ? (
            <ScrollView
              style={size === 'large' ? s.fill : s.shrink}
              contentContainerStyle={{
                paddingHorizontal: padded ? gutter : 0,
                paddingTop: hasHeader ? space.sm : 0,
                paddingBottom: (footer ? 0 : bottomPad) + space.lg,
              }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            >
              {children}
            </ScrollView>
          ) : (
            <View
              style={[
                size === 'large' ? s.fill : s.shrink,
                { paddingHorizontal: padded ? gutter : 0, paddingBottom: footer ? 0 : bottomPad },
              ]}
            >
              {children}
            </View>
          )}
          {footer ? (
            <View style={[s.footer, { paddingHorizontal: gutter, paddingBottom: bottomPad + space.md }]}>{footer}</View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const useSheetStyles = makeStyles((t) => ({
  positioner: {
    flex: 1,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  sheet: {
    overflow: 'hidden',
    // Lets a tall sheet give way to the keyboard (KeyboardAvoidingView padding) instead of
    // pushing its header off the top of the screen.
    flexShrink: 1,
    ...continuousCorners,
  },
  grabberZone: {
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: t.colors.border,
  },
  fill: {
    flex: 1,
  },
  shrink: {
    flexGrow: 0,
    flexShrink: 1,
  },
  footer: {
    paddingTop: space.md,
  },
}));

// ---------------------------------------------------------------------------
// ActionSheet
// ---------------------------------------------------------------------------

export interface ActionSheetAction {
  label: string;
  icon?: IconName;
  destructive?: boolean;
  disabled?: boolean;
  /** Runs after the sheet has fully closed, so it may open a dialog or another sheet. */
  onPress: () => void;
}

export interface ActionSheetProps {
  visible: boolean;
  /** Set `visible` false here. Also called when an action is chosen. */
  onDismiss: () => void;
  title?: string;
  message?: string;
  actions: ActionSheetAction[];
  /** Default 'Cancel'. */
  cancelLabel?: string;
  testID?: string;
}

/** List of actions for an item or a context ("…" menus, long press, "+" menus). */
export function ActionSheet({
  visible,
  onDismiss,
  title,
  message,
  actions,
  cancelLabel = 'Cancel',
  testID,
}: ActionSheetProps) {
  const pending = useRef<(() => void) | null>(null);
  const s = useActionStyles();
  return (
    <Sheet
      visible={visible}
      onDismiss={onDismiss}
      onClosed={() => {
        const run = pending.current;
        pending.current = null;
        run?.();
      }}
      maxWidth={420}
      accessibilityLabel={title ?? 'Actions'}
      testID={testID}
    >
      {title || message ? (
        <View style={s.heading}>
          {title ? (
            <Text variant="footnote" weight="semibold" color="secondary" align="center">
              {title}
            </Text>
          ) : null}
          {message ? (
            <Text variant="footnote" color="secondary" align="center" style={s.message}>
              {message}
            </Text>
          ) : null}
        </View>
      ) : null}
      <Section style={s.group}>
        {actions.map((action, index) => (
          <Row
            key={`${index}-${action.label}`}
            title={action.label}
            icon={action.icon}
            iconTone={action.destructive ? 'destructive' : 'accent'}
            destructive={action.destructive}
            disabled={action.disabled}
            onPress={() => {
              pending.current = action.onPress;
              onDismiss();
            }}
          />
        ))}
      </Section>
      <Section style={s.cancelGroup}>
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          style={({ pressed }) => [s.cancel, pressed && s.cancelPressed]}
        >
          <Text variant="body" weight="semibold" color="accent">
            {cancelLabel}
          </Text>
        </Pressable>
      </Section>
    </Sheet>
  );
}

const useActionStyles = makeStyles((t) => ({
  heading: {
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
  },
  message: {
    marginTop: space.xxs,
  },
  group: {
    marginBottom: space.sm,
  },
  cancelGroup: {
    marginBottom: 0,
  },
  cancel: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelPressed: {
    backgroundColor: t.colors.fillPressed,
  },
}));
