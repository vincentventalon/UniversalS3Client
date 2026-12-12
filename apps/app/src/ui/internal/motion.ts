import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, ModalProps, Platform } from 'react-native';

const isJest = !!(globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
  ?.JEST_WORKER_ID;

/**
 * The native driver does not exist on web (using it only logs a warning), and
 * under Jest the native module is a mock that never reports completion, so
 * close animations (and awaited dialogs) would never settle in tests.
 */
export const USE_NATIVE_DRIVER = Platform.OS !== 'web' && !isJest;

/** Infinite loops (skeleton pulse, indeterminate bars) are skipped under Jest, like Reduce Motion. */
export const LOOPS_ENABLED = !isJest;

/** Follows the OS "Reduce Motion" setting (prefers-reduced-motion on web). */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((value) => {
        if (mounted && value) setReduced(true);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (value: boolean) => setReduced(value));
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

interface PresenceOptions {
  enterDuration: number;
  exitDuration: number;
  onClosed?: () => void;
}

/**
 * Mount / animate / unmount sequencing for RN Modal based overlays.
 *
 * - `mounted` drives `<Modal visible>`; it stays true during the exit animation.
 * - `progress` goes 0 → 1 on enter and back on exit.
 * - `onClosed` fires once the Modal is really gone (iOS and web: Modal onDismiss;
 *   elsewhere, or if onDismiss never comes, a short timer). That is the only safe
 *   moment to present another Modal on iOS.
 */
export function useModalPresence(visible: boolean, { enterDuration, exitDuration, onClosed }: PresenceOptions) {
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  const reduceMotion = useReducedMotion();
  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;
  const pendingClosed = useRef(false);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fireClosed = useCallback(() => {
    if (fallbackTimer.current) {
      clearTimeout(fallbackTimer.current);
      fallbackTimer.current = null;
    }
    if (!pendingClosed.current) return;
    pendingClosed.current = false;
    onClosedRef.current?.();
  }, []);

  useEffect(() => {
    if (visible) setMounted(true);
  }, [visible]);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      Animated.timing(progress, {
        toValue: 1,
        duration: reduceMotion ? 0 : enterDuration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
      return;
    }
    Animated.timing(progress, {
      toValue: 0,
      duration: reduceMotion ? 0 : exitDuration,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(({ finished }) => {
      if (!finished) return;
      pendingClosed.current = true;
      setMounted(false);
      const delay = Platform.OS === 'ios' || Platform.OS === 'web' ? 500 : 0;
      fallbackTimer.current = setTimeout(fireClosed, delay);
    });
  }, [mounted, visible, progress, reduceMotion, enterDuration, exitDuration, fireClosed]);

  useEffect(
    () => () => {
      progress.stopAnimation();
      if (fallbackTimer.current) clearTimeout(fallbackTimer.current);
    },
    [progress]
  );

  return { mounted, progress, reduceMotion, onModalDismiss: fireClosed };
}

/** All orientations: RN Modal defaults to portrait only, which breaks iPad / Mac landscape. */
export const MODAL_ORIENTATIONS: NonNullable<ModalProps['supportedOrientations']> = [
  'portrait',
  'portrait-upside-down',
  'landscape',
  'landscape-left',
  'landscape-right',
];
