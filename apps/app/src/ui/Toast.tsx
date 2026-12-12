import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { continuousCorners, layout, makeStyles, radius, space, useAppTheme } from '../theme';
import { Icon, IconName } from './Icon';
import { useInsets } from './internal/insets';
import { USE_NATIVE_DRIVER, useReducedMotion } from './internal/motion';
import { Text } from './Text';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  message: string;
  title?: string;
  /** Default 'info'. */
  type?: ToastType;
  /** One short action ("Undo", "View", "Retry"). Pressing it also dismisses the toast. */
  action?: ToastAction;
  /** ms. Default 3000 (info / success), 5000 (error or with an action). */
  duration?: number;
  /** Override the type icon. */
  icon?: IconName;
}

export interface ToastApi {
  show(options: ToastOptions): string;
  success(message: string, options?: Omit<ToastOptions, 'message' | 'type'>): string;
  error(message: string, options?: Omit<ToastOptions, 'message' | 'type'>): string;
  info(message: string, options?: Omit<ToastOptions, 'message' | 'type'>): string;
  /** Dismiss the given toast, or the current one. */
  dismiss(id?: string): void;
}

interface ToastState extends ToastOptions {
  id: string;
}

interface ToastContextValue {
  api: ToastApi;
  setObstruction: (key: string, height: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const noopApi: ToastApi = {
  show: () => '',
  success: () => '',
  error: () => '',
  info: () => '',
  dismiss: () => {},
};

/**
 * Toasts: `const toast = useToast(); toast.success('Copied');`
 * Works anywhere under <UIProvider>; without one it is a silent no-op.
 */
export function useToast(): ToastApi {
  return useContext(ToastContext)?.api ?? noopApi;
}

let obstructionSeq = 0;

/** Registers bottom chrome (Screen footers do this) so toasts float above it. */
export function useToastObstruction(height: number) {
  const ctx = useContext(ToastContext);
  const key = useRef(`o${++obstructionSeq}`).current;
  const setObstruction = ctx?.setObstruction;
  useEffect(() => {
    setObstruction?.(key, height);
  }, [setObstruction, key, height]);
  useEffect(() => () => setObstruction?.(key, 0), [setObstruction, key]);
}

let toastSeq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<ToastState | null>(null);
  const [obstructions, setObstructions] = useState<Record<string, number>>({});

  const dismiss = useCallback((id?: string) => {
    setCurrent((prev) => (prev && (!id || prev.id === id) ? null : prev));
  }, []);

  const api = useMemo<ToastApi>(() => {
    const show = (options: ToastOptions) => {
      const id = `t${++toastSeq}`;
      setCurrent({ ...options, id });
      return id;
    };
    return {
      show,
      success: (message, options) => show({ ...options, message, type: 'success' }),
      error: (message, options) => show({ ...options, message, type: 'error' }),
      info: (message, options) => show({ ...options, message, type: 'info' }),
      dismiss,
    };
  }, [dismiss]);

  const setObstruction = useCallback((key: string, height: number) => {
    setObstructions((prev) => {
      if ((prev[key] ?? 0) === height) return prev;
      const next = { ...prev };
      if (height > 0) next[key] = height;
      else delete next[key];
      return next;
    });
  }, []);

  const value = useMemo(() => ({ api, setObstruction }), [api, setObstruction]);
  const obstruction = Object.values(obstructions).reduce((max, h) => Math.max(max, h), 0);

  return (
    <ToastContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        <ToastHost toast={current} onDismiss={dismiss} obstruction={obstruction} />
      </View>
    </ToastContext.Provider>
  );
}

function defaultDuration(t: ToastOptions) {
  if (t.duration != null) return t.duration;
  return t.type === 'error' || t.action ? 5000 : 3000;
}

function ToastHost({
  toast,
  onDismiss,
  obstruction,
}: {
  toast: ToastState | null;
  onDismiss: (id?: string) => void;
  obstruction: number;
}) {
  const insets = useInsets();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const anim = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState<ToastState | null>(toast);
  const [keyboard, setKeyboard] = useState(0);

  useEffect(() => () => anim.stopAnimation(), [anim]);

  // Keep the toast above the keyboard.
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s = Keyboard.addListener(showEvt, (e) => setKeyboard(e.endCoordinates?.height ?? 0));
    const h = Keyboard.addListener(hideEvt, () => setKeyboard(0));
    return () => {
      s?.remove?.();
      h?.remove?.();
    };
  }, []);

  // Enter / swap / exit.
  useEffect(() => {
    if (toast) {
      setShown(toast);
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: reduceMotion ? 0 : 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
      const announcement = toast.title ? `${toast.title}. ${toast.message}` : toast.message;
      AccessibilityInfo.announceForAccessibility?.(announcement);
      const timer = setTimeout(() => onDismiss(toast.id), defaultDuration(toast));
      return () => clearTimeout(timer);
    }
    Animated.timing(anim, {
      toValue: 0,
      duration: reduceMotion ? 0 : 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(({ finished }) => {
      if (finished) setShown(null);
    });
    return undefined;
  }, [toast, anim, onDismiss, reduceMotion]);

  if (!shown) return null;

  const bottom = Math.max(insets.bottom, obstruction, keyboard) + space.sm;
  const cardWidth = Math.min(width - space.lg * 2 - insets.left - insets.right, layout.toastMaxWidth);

  return (
    <View style={[styles.host, { bottom }]}>
      <Animated.View
        style={{
          width: cardWidth,
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        }}
      >
        <ToastCard toast={shown} onDismiss={() => onDismiss(shown.id)} />
      </Animated.View>
    </View>
  );
}

const TYPE_ICON: Record<ToastType, IconName> = {
  success: 'check-circle',
  error: 'alert-circle',
  info: 'information',
};

function ToastCard({ toast, onDismiss }: { toast: ToastState; onDismiss: () => void }) {
  const theme = useAppTheme();
  const s = useCardStyles();
  const type = toast.type ?? 'info';
  const iconColor =
    type === 'success'
      ? theme.colors.inverseSuccess
      : type === 'error'
        ? theme.colors.inverseDestructive
        : theme.colors.inverseAccent;
  return (
    <View style={s.card} aria-live="polite" accessibilityRole="alert">
      <Pressable
        style={s.main}
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={toast.title ? `${toast.title}. ${toast.message}` : toast.message}
        accessibilityHint="Dismisses the message"
      >
        <Icon name={toast.icon ?? TYPE_ICON[type]} size={22} color={iconColor} style={s.icon} />
        <View style={s.texts}>
          {toast.title ? (
            <Text variant="subhead" weight="semibold" color="inverse" numberOfLines={2}>
              {toast.title}
            </Text>
          ) : null}
          <Text variant="subhead" color={toast.title ? 'inverseSecondary' : 'inverse'} numberOfLines={3}>
            {toast.message}
          </Text>
        </View>
      </Pressable>
      {toast.action ? (
        <Pressable
          onPress={() => {
            toast.action?.onPress();
            onDismiss();
          }}
          accessibilityRole="button"
          accessibilityLabel={toast.action.label}
          style={({ pressed }) => [s.action, { opacity: pressed ? 0.5 : 1 }]}
        >
          <Text variant="subhead" weight="semibold" color="inherit" style={{ color: theme.colors.inverseAccent }}>
            {toast.action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
});

const useCardStyles = makeStyles((t) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: t.colors.inverseSurface,
    borderRadius: radius.lg,
    minHeight: 52,
    ...continuousCorners,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
  },
  icon: {
    marginRight: space.md,
  },
  texts: {
    flex: 1,
  },
  action: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
}));
