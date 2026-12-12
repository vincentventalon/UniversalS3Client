import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { continuousCorners, layout, makeStyles, radius, space, useAppTheme } from '../theme';
import { Button, IconButton } from './Button';
import { Icon, IconName } from './Icon';
import { LOOPS_ENABLED, USE_NATIVE_DRIVER, useReducedMotion } from './internal/motion';
import { useScreenLayout } from './layout';
import { Text } from './Text';

// ---------------------------------------------------------------------------
// ProgressBar
// ---------------------------------------------------------------------------

export interface ProgressBarProps {
  /** 0…1. Omit for an indeterminate bar. */
  progress?: number;
  tone?: 'accent' | 'success' | 'destructive';
  /** Default 4. */
  height?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({ progress, tone = 'accent', height = 4, accessibilityLabel, style }: ProgressBarProps) {
  const theme = useAppTheme();
  const reduceMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const slide = useRef(new Animated.Value(0)).current;
  const indeterminate = progress == null;
  const fill =
    tone === 'success'
      ? theme.colors.success
      : tone === 'destructive'
        ? theme.colors.destructive
        : theme.colors.accentFill;

  useEffect(() => {
    if (!indeterminate || reduceMotion || !LOOPS_ENABLED || trackWidth === 0) return;
    slide.setValue(0);
    const loop = Animated.loop(
      Animated.timing(slide, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [indeterminate, reduceMotion, trackWidth, slide]);

  const pct = Math.round(Math.min(1, Math.max(0, progress ?? 0)) * 100);
  const segment = trackWidth * 0.35;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : pct}
      aria-busy={indeterminate}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      style={[
        { height, borderRadius: radius.pill, backgroundColor: theme.colors.fillSecondary, overflow: 'hidden' },
        style,
      ]}
    >
      {indeterminate ? (
        <Animated.View
          style={{
            width: reduceMotion ? '100%' : segment,
            height,
            borderRadius: radius.pill,
            backgroundColor: fill,
            opacity: reduceMotion ? 0.5 : 1,
            transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-segment, trackWidth] }) }],
          }}
        />
      ) : (
        <View style={{ width: `${pct}%`, height, borderRadius: radius.pill, backgroundColor: fill }} />
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Banner
// ---------------------------------------------------------------------------

export type BannerTone = 'info' | 'success' | 'warning' | 'error';

export interface BannerProps {
  tone?: BannerTone;
  title?: string;
  message: string;
  icon?: IconName;
  action?: { label: string; onPress: () => void };
  onDismiss?: () => void;
  /** 'inline' (default): rounded card in content. 'bar': full-bleed strip (under a header). */
  variant?: 'inline' | 'bar';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const BANNER_ICON: Record<BannerTone, IconName> = {
  info: 'information-outline',
  success: 'check-circle-outline',
  warning: 'alert-outline',
  error: 'alert-circle-outline',
};

/**
 * Persistent inline message: form submit errors ("Couldn't connect: 403…"),
 * partial failures, offline. Stays until the condition changes.
 */
export function Banner({
  tone = 'info',
  title,
  message,
  icon,
  action,
  onDismiss,
  variant = 'inline',
  style,
  testID,
}: BannerProps) {
  const theme = useAppTheme();
  const s = useBannerStyles();
  const { maxWidth, gutter } = useScreenLayout();
  const c = theme.colors;
  const toneColor =
    tone === 'error' ? c.destructive : tone === 'warning' ? c.warning : tone === 'success' ? c.success : c.accent;
  const background =
    tone === 'error'
      ? c.destructiveTint
      : tone === 'warning'
        ? c.warningTint
        : tone === 'success'
          ? c.successTint
          : c.accentTint;
  const content = (
    <>
      <Icon name={icon ?? BANNER_ICON[tone]} size={20} color={toneColor} style={s.icon} />
      <View style={s.texts}>
        {title ? (
          <Text variant="subhead" weight="semibold">
            {title}
          </Text>
        ) : null}
        <Text variant={variant === 'bar' ? 'footnote' : 'subhead'}>{message}</Text>
        {action ? (
          <Pressable
            onPress={action.onPress}
            accessibilityRole="button"
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            style={({ pressed }) => [s.action, { opacity: pressed ? 0.5 : 1 }]}
          >
            <Text variant="subhead" weight="semibold" color="accent">
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {onDismiss ? (
        <IconButton icon="close" size="small" color="secondary" accessibilityLabel="Dismiss" onPress={onDismiss} />
      ) : null}
    </>
  );
  const role = tone === 'error' || tone === 'warning' ? 'alert' : undefined;
  if (variant === 'bar') {
    // Full-bleed background, content aligned with the screen column.
    return (
      <View
        testID={testID}
        accessibilityRole={role}
        aria-live="polite"
        style={[{ backgroundColor: background }, style]}
      >
        <View
          style={[
            s.banner,
            s.bar,
            {
              width: '100%',
              alignSelf: 'center',
              maxWidth: Number.isFinite(maxWidth) ? maxWidth : undefined,
              paddingHorizontal: gutter,
            },
          ]}
        >
          {content}
        </View>
      </View>
    );
  }
  return (
    <View
      testID={testID}
      accessibilityRole={role}
      aria-live="polite"
      style={[s.banner, s.inline, { backgroundColor: background }, style]}
    >
      {content}
    </View>
  );
}

const useBannerStyles = makeStyles(() => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  inline: {
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingLeft: space.md,
    paddingRight: space.sm,
    marginBottom: space.lg,
    ...continuousCorners,
  },
  bar: {
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
  },
  icon: {
    marginRight: space.sm + 2,
    marginTop: 0,
  },
  texts: {
    flex: 1,
    paddingRight: space.xs,
  },
  action: {
    alignSelf: 'flex-start',
    marginTop: space.xs + 2,
  },
}));

/** Full-bleed offline strip. Put it in `<Screen banner={…}>`. Renders nothing when online. */
export function OfflineBanner({
  visible,
  message = "You're offline. Changes can't be saved until you reconnect.",
  onRetry,
}: {
  visible: boolean;
  message?: string;
  onRetry?: () => void;
}) {
  if (!visible) return null;
  return (
    <Banner
      variant="bar"
      tone="warning"
      icon="wifi-off"
      message={message}
      action={onRetry ? { label: 'Retry', onPress: onRetry } : undefined}
    />
  );
}

// ---------------------------------------------------------------------------
// ProgressBanner (uploads, batch operations)
// ---------------------------------------------------------------------------

export interface ProgressBannerProps {
  /** "Uploading 3 files" / "Uploaded 3 files" / "2 of 3 uploads failed". */
  title: string;
  /** "photo.jpg · 1.2 MB of 4 MB". */
  subtitle?: string;
  /** 0…1, omit for indeterminate. Ignored once status is not 'active'. */
  progress?: number;
  status?: 'active' | 'success' | 'error';
  onCancel?: () => void;
  /** Shown once finished (status success / error). */
  onDismiss?: () => void;
  /** One follow-up once finished, e.g. { label: 'Retry Failed' } after partial failures. */
  action?: { label: string; onPress: () => void };
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Card showing a long-running batch (uploads, copies, deletes) without blocking the screen. */
export function ProgressBanner({
  title,
  subtitle,
  progress,
  status = 'active',
  onCancel,
  onDismiss,
  action,
  icon,
  style,
  testID,
}: ProgressBannerProps) {
  const s = useProgressStyles();
  const statusIcon: IconName =
    status === 'success' ? 'check-circle' : status === 'error' ? 'alert-circle' : (icon ?? 'tray-arrow-up');
  const statusColor = status === 'success' ? 'success' : status === 'error' ? 'destructive' : 'accent';
  return (
    <View style={[s.card, style]} testID={testID} aria-live="polite">
      <View style={s.top}>
        <Icon name={statusIcon} size={22} color={statusColor} style={s.icon} />
        <View style={s.texts}>
          <Text variant="subhead" weight="semibold" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="footnote" color="secondary" numberOfLines={1} tabular>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {status === 'active' && onCancel ? (
          <Button title="Cancel" variant="plain" size="small" onPress={onCancel} />
        ) : null}
        {status !== 'active' && action ? (
          <Button title={action.label} variant="plain" size="small" onPress={action.onPress} />
        ) : null}
        {status !== 'active' && onDismiss ? (
          <IconButton icon="close" size="small" color="secondary" accessibilityLabel="Dismiss" onPress={onDismiss} />
        ) : null}
      </View>
      {status === 'active' ? <ProgressBar progress={progress} style={s.bar} accessibilityLabel={title} /> : null}
    </View>
  );
}

const useProgressStyles = makeStyles((t) => ({
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    minHeight: layout.minTouchTarget,
    ...continuousCorners,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: space.md,
  },
  texts: {
    flex: 1,
  },
  bar: {
    marginTop: space.sm + 2,
    marginRight: space.sm,
  },
}));
