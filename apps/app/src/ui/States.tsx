import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, DimensionValue, StyleProp, View, ViewStyle } from 'react-native';
import { continuousCorners, layout, makeStyles, radius, space, useAppTheme } from '../theme';
import { Button } from './Button';
import { Icon, IconName } from './Icon';
import { Card } from './List';
import { LOOPS_ENABLED, USE_NATIVE_DRIVER, useReducedMotion } from './internal/motion';
import { Text } from './Text';

export interface StateAction {
  label: string;
  onPress: () => void;
  icon?: IconName;
}

const useStateStyles = makeStyles(() => ({
  fill: {
    flex: 1,
    justifyContent: 'center',
  },
  wrap: {
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    paddingHorizontal: space.xxl,
    paddingVertical: space.xxxl,
  },
  icon: {
    marginBottom: space.md,
  },
  message: {
    marginTop: space.xs + 2,
  },
  actions: {
    marginTop: space.xl,
    alignItems: 'center',
    gap: space.xs,
  },
  details: {
    marginTop: space.lg,
    alignSelf: 'stretch',
  },
  detailRow: {
    marginBottom: space.sm,
  },
}));

// ---------------------------------------------------------------------------
// EmptyState
// ---------------------------------------------------------------------------

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message?: string;
  /** Primary way out ("Add Connection", "Upload Files"). */
  action?: StateAction;
  secondaryAction?: StateAction;
  /** Fill and centre in the available space (default true). False for inline use. */
  fill?: boolean;
  testID?: string;
}

/** Nothing to show yet: say why and offer the next step. */
export function EmptyState({ icon, title, message, action, secondaryAction, fill = true, testID }: EmptyStateProps) {
  const s = useStateStyles();
  return (
    <View style={fill ? s.fill : undefined} testID={testID}>
      <View style={s.wrap}>
        {icon ? <Icon name={icon} size={56} color="tertiary" style={s.icon} /> : null}
        <Text variant="title3" align="center" accessibilityRole="header">
          {title}
        </Text>
        {message ? (
          <Text variant="subhead" color="secondary" align="center" style={s.message}>
            {message}
          </Text>
        ) : null}
        {action || secondaryAction ? (
          <View style={s.actions}>
            {action ? <Button title={action.label} icon={action.icon} onPress={action.onPress} /> : null}
            {secondaryAction ? (
              <Button
                title={secondaryAction.label}
                icon={secondaryAction.icon}
                variant="plain"
                onPress={secondaryAction.onPress}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// ErrorState
// ---------------------------------------------------------------------------

export interface ErrorStateProps {
  /** Default "Couldn't load". */
  title?: string;
  /** Plain-language cause and what to do ("Check the access key and secret."). */
  message: string;
  onRetry?: () => void;
  /** Default 'Try Again'. */
  retryLabel?: string;
  retrying?: boolean;
  secondaryAction?: StateAction;
  /** Technical details behind a "Show Details" toggle (endpoint, region, raw error). */
  details?: { label: string; value: string }[];
  /** Default 'alert-circle-outline'. Use 'wifi-off' for network errors. */
  icon?: IconName;
  fill?: boolean;
  testID?: string;
}

/** A load failed and the screen has nothing else to show. Not for action failures (use a toast). */
export function ErrorState({
  title = "Couldn't load",
  message,
  onRetry,
  retryLabel = 'Try Again',
  retrying = false,
  secondaryAction,
  details,
  icon = 'alert-circle-outline',
  fill = true,
  testID,
}: ErrorStateProps) {
  const s = useStateStyles();
  const [showDetails, setShowDetails] = useState(false);
  return (
    <View style={fill ? s.fill : undefined} testID={testID}>
      <View style={s.wrap}>
        <Icon name={icon} size={52} color="destructive" style={s.icon} />
        <Text variant="title3" align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="subhead" color="secondary" align="center" style={s.message}>
          {message}
        </Text>
        <View style={s.actions}>
          {onRetry ? <Button title={retryLabel} icon="refresh" onPress={onRetry} loading={retrying} /> : null}
          {secondaryAction ? (
            <Button
              title={secondaryAction.label}
              icon={secondaryAction.icon}
              variant="plain"
              onPress={secondaryAction.onPress}
            />
          ) : null}
          {details && details.length > 0 ? (
            <Button
              title={showDetails ? 'Hide Details' : 'Show Details'}
              variant="plain"
              size="small"
              onPress={() => setShowDetails((v) => !v)}
            />
          ) : null}
        </View>
        {showDetails && details ? (
          <Card style={s.details}>
            {details.map((d) => (
              <View key={d.label} style={s.detailRow}>
                <Text variant="caption1" color="secondary">
                  {d.label}
                </Text>
                <Text variant="footnote" mono selectable>
                  {d.value}
                </Text>
              </View>
            ))}
          </Card>
        ) : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// LoadingState
// ---------------------------------------------------------------------------

export interface LoadingStateProps {
  /** Short label under the spinner ("Loading files…"). */
  label?: string;
  /** Fill and centre (default true). */
  fill?: boolean;
  testID?: string;
}

/** Spinner for a whole region. Prefer SkeletonList for lists that load in under a few seconds. */
export function LoadingState({ label, fill = true, testID }: LoadingStateProps) {
  const theme = useAppTheme();
  const s = useStateStyles();
  return (
    <View
      style={fill ? s.fill : undefined}
      testID={testID}
      accessible
      accessibilityLabel={label ?? 'Loading'}
      aria-busy
    >
      <View style={s.wrap}>
        <ActivityIndicator color={theme.colors.textSecondary} />
        {label ? (
          <Text variant="footnote" color="secondary" align="center" style={s.message}>
            {label}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Skeletons
// ---------------------------------------------------------------------------

const PulseContext = createContext<Animated.Value | null>(null);

function usePulse(): Animated.Value {
  const shared = useContext(PulseContext);
  const own = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReducedMotion();
  const value = shared ?? own;
  useEffect(() => {
    if (shared || reduceMotion || !LOOPS_ENABLED) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(own, { toValue: 0.45, duration: 700, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(own, { toValue: 1, duration: 700, useNativeDriver: USE_NATIVE_DRIVER }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [shared, own, reduceMotion]);
  return value;
}

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  /** Default radius.xs. */
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Pulsing placeholder block (respects Reduce Motion). */
export function Skeleton({ width = '100%', height = 14, borderRadius = radius.xs, style }: SkeletonProps) {
  const theme = useAppTheme();
  const opacity = usePulse();
  return (
    <Animated.View
      aria-hidden
      style={[
        { width, height, borderRadius, backgroundColor: theme.colors.skeleton, opacity },
        continuousCorners,
        style,
      ]}
    />
  );
}

export interface SkeletonRowProps {
  /** Leading tile placeholder (default true). */
  leading?: boolean;
  /** Second line (default true). */
  subtitle?: boolean;
  /** Hairline above (default true). */
  separator?: boolean;
}

/** Placeholder with the geometry of a file Row. */
export function SkeletonRow({ leading = true, subtitle = true, separator = true }: SkeletonRowProps) {
  const theme = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg, minHeight: 60 }}>
      {leading ? (
        <Skeleton
          width={layout.fileIconSize}
          height={layout.fileIconSize}
          borderRadius={radius.sm}
          style={{ marginRight: space.md }}
        />
      ) : null}
      <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center', paddingRight: space.lg }}>
        {separator ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: layout.hairline,
              backgroundColor: theme.colors.separator,
            }}
          />
        ) : null}
        <Skeleton width="62%" height={14} />
        {subtitle ? <Skeleton width="34%" height={11} style={{ marginTop: space.sm }} /> : null}
      </View>
    </View>
  );
}

/** N skeleton rows sharing one pulse. Use while the first page of a list loads. */
export function SkeletonList({ count = 8, leading = true, subtitle = true }: { count?: number } & SkeletonRowProps) {
  const pulse = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (reduceMotion || !LOOPS_ENABLED) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: USE_NATIVE_DRIVER }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);
  return (
    <PulseContext.Provider value={pulse}>
      <View accessible accessibilityLabel="Loading" aria-busy>
        {Array.from({ length: count }, (_, i) => (
          <SkeletonRow key={i} leading={leading} subtitle={subtitle} separator={i > 0} />
        ))}
      </View>
    </PulseContext.Provider>
  );
}
