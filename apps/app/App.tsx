// Polyfill for crypto.getRandomValues(): must be imported first.
import './src/utils/polyfills';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import appConfig from './app.json';
import { getBucketName } from './src/components/connectionModel';
import { NetworkStatusProvider } from './src/components/NetworkStatus';
import ProviderDetails from './src/components/ProviderDetails';
import ProviderForm from './src/components/ProviderForm';
import ProviderList from './src/components/ProviderList';
import Settings from './src/components/Settings';
import { ClipboardProvider } from './src/context/ClipboardContext';
import { resetAppData } from './src/services/appReset';
import { getProviders, saveProviders } from './src/services/secureStorage';
import { S3Provider } from './src/types';
import { UIProvider, useAppTheme, useDialog, useToast } from './src/ui';

const APP_VERSION: string = appConfig.expo.version;
const IS_JEST = !!(globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
  ?.JEST_WORKER_ID;
const USE_NATIVE_DRIVER = Platform.OS !== 'web' && !IS_JEST;

type Route = { name: 'settings' } | { name: 'bucket'; provider: S3Provider };

// Dev-only, web-only: `?scheme=light|dark` forces the appearance for the browser test bench
// (it can't switch the OS appearance). Never active on iOS or in release builds.
const DEV_SCHEME =
  __DEV__ && Platform.OS === 'web' && typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('scheme') as 'light' | 'dark' | null)
    : null;

export default function App() {
  return (
    <SafeAreaProvider>
      <UIProvider colorScheme={DEV_SCHEME ?? 'system'}>
        <NetworkStatusProvider>
          <ClipboardProvider>
            <AppShell />
          </ClipboardProvider>
        </NetworkStatusProvider>
      </UIProvider>
    </SafeAreaProvider>
  );
}

function AppShell() {
  const toast = useToast();
  const dialog = useDialog();

  // ---- Saved connections -------------------------------------------------
  const [providers, setProviders] = useState<S3Provider[]>([]);
  const providersRef = useRef(providers);
  providersRef.current = providers;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const writeQueue = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setProviders(await getProviders());
    } catch (error) {
      // Never fall back to an empty list here: the next save would overwrite the Keychain with it.
      setLoadError(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Storage writes run one at a time: saveProviders rewrites the whole list. */
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = writeQueue.current.then(task);
    writeQueue.current = run.catch(() => undefined);
    return run;
  }, []);
  const persist = useCallback((next: S3Provider[]) => enqueue(() => saveProviders(next)), [enqueue]);

  // ---- Navigation: home stays mounted, one screen slides over it ----------
  const { width } = useWindowDimensions();
  const nav = useRef(new Animated.Value(0)).current;
  const [route, setRoute] = useState<Route | null>(null);
  const leaving = useRef(false);
  const reduceMotion = useReduceMotion();

  const push = useCallback(
    (next: Route) => {
      leaving.current = false;
      nav.setValue(reduceMotion ? 1 : 0);
      setRoute(next);
    },
    [nav, reduceMotion]
  );

  useEffect(() => {
    if (!route || leaving.current) return;
    Animated.timing(nav, {
      toValue: 1,
      duration: reduceMotion ? 0 : 340,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [route, nav, reduceMotion]);

  const pop = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(nav, {
      toValue: 0,
      duration: reduceMotion ? 0 : 280,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(() => {
      leaving.current = false;
      setRoute(null);
    });
  }, [nav, reduceMotion]);

  useEffect(() => {
    if (!route) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      pop();
      return true;
    });
    return () => sub.remove();
  }, [route, pop]);

  const openBucket = useCallback((provider: S3Provider) => push({ name: 'bucket', provider }), [push]);

  // ---- Add / edit sheet --------------------------------------------------
  const [form, setForm] = useState<{ session: number; visible: boolean; initial: S3Provider | null }>({
    session: 0,
    visible: false,
    initial: null,
  });
  /** Runs once the sheet has closed: toasts are drawn under open modals. */
  const afterFormClosed = useRef<(() => void) | null>(null);

  const openForm = (initial: S3Provider | null) => setForm((f) => ({ session: f.session + 1, visible: true, initial }));
  const closeForm = () => setForm((f) => ({ ...f, visible: false }));

  const saveConnection = async (provider: S3Provider) => {
    // The list on screen must be the stored one: saving rewrites the whole Keychain list.
    if (loading || loadError) throw new Error('Saved connections are not loaded');
    const editing = form.initial != null;
    const current = providersRef.current;
    const next = editing ? current.map((p) => (p.id === provider.id ? provider : p)) : [...current, provider];
    await persist(next);
    setProviders(next);
    const bucket = getBucketName(provider);
    afterFormClosed.current = () =>
      toast.show({
        type: 'success',
        message: editing ? `“${bucket}” updated` : `“${bucket}” added`,
        action: editing ? undefined : { label: 'Open', onPress: () => openBucket(provider) },
      });
    closeForm();
  };

  // ---- Removing ----------------------------------------------------------
  const restore = useCallback(
    (snapshot: S3Provider[]) => {
      setProviders(snapshot);
      persist(snapshot).catch(() => toast.error("Couldn't restore. Add the bucket again."));
    },
    [persist, toast]
  );

  const removeNow = useCallback(
    (provider: S3Provider) => {
      const before = providersRef.current;
      const next = before.filter((p) => p.id !== provider.id);
      if (next.length === before.length) return;
      setProviders(next);
      const bucket = getBucketName(provider);
      persist(next).then(
        () =>
          toast.show({
            type: 'success',
            message: `“${bucket}” removed`,
            action: { label: 'Undo', onPress: () => restore(before) },
          }),
        () => {
          setProviders(before);
          toast.error(`Couldn't remove “${bucket}”. Try again.`);
        }
      );
    },
    [persist, restore, toast]
  );

  const confirmRemove = async (provider: S3Provider) => {
    const ok = await dialog.confirm({
      title: `Remove “${getBucketName(provider)}” from the app?`,
      message:
        'Your bucket and its files stay untouched. Only the saved connection and its keys are removed from this device.',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (ok) removeNow(provider);
  };

  const confirmRemoveAll = async () => {
    const before = providersRef.current;
    const count = before.length;
    if (count === 0) return;
    const ok = await dialog.confirm({
      title: count === 1 ? 'Remove the saved bucket?' : `Remove all ${count} buckets?`,
      message:
        'Your buckets and their files stay untouched. The connections and their keys are removed from this device.',
      confirmLabel: count === 1 ? 'Remove' : 'Remove All',
      destructive: true,
    });
    if (!ok) return;
    try {
      await enqueue(async () => {
        if (Platform.OS === 'web') {
          await saveProviders([]);
        } else if (!(await resetAppData())) {
          throw new Error('Reset failed');
        }
      });
      setProviders([]);
      toast.show({
        type: 'success',
        message: count === 1 ? 'Bucket removed' : `${count} buckets removed`,
        action: { label: 'Undo', onPress: () => restore(before) },
      });
    } catch {
      toast.error("Couldn't remove the buckets. Try again.");
      load();
    }
  };

  // ---- Render ------------------------------------------------------------
  const theme = useAppTheme();
  const covered = route != null;
  const homeShift = nav.interpolate({ inputRange: [0, 1], outputRange: [0, -width * 0.3] });
  const topShift = nav.interpolate({ inputRange: [0, 1], outputRange: [width, 0] });
  const dim = nav.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] });

  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.bgGrouped }]}>
      <Animated.View
        style={[styles.fill, { transform: [{ translateX: homeShift }] }]}
        pointerEvents={covered ? 'none' : 'auto'}
        importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={covered}
        aria-hidden={covered}
      >
        <ProviderList
          providers={providers}
          loading={loading}
          loadError={loadError}
          onRetryLoad={load}
          onOpen={openBucket}
          onAdd={() => openForm(null)}
          onEdit={(p) => openForm(p)}
          onRemove={confirmRemove}
          onOpenSettings={() => push({ name: 'settings' })}
        />
        {covered ? (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay, opacity: dim }]}
          />
        ) : null}
      </Animated.View>

      {route ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.colors.bgBase, transform: [{ translateX: topShift }] },
          ]}
        >
          {route.name === 'settings' ? (
            <Settings
              onBack={pop}
              appVersion={APP_VERSION}
              connectionCount={providers.length}
              onRemoveAll={confirmRemoveAll}
            />
          ) : (
            <ProviderDetails key={route.provider.id} provider={route.provider} onBack={pop} />
          )}
        </Animated.View>
      ) : null}

      {form.session > 0 ? (
        <ProviderForm
          key={form.session}
          visible={form.visible}
          initial={form.initial}
          existing={providers}
          onCancel={closeForm}
          onSave={saveConnection}
          onRemove={(p) => {
            afterFormClosed.current = () => removeNow(p);
            closeForm();
          }}
          onClosed={() => {
            const run = afterFormClosed.current;
            afterFormClosed.current = null;
            run?.();
          }}
        />
      ) : null}
    </View>
  );
}

/** Follows the OS "Reduce Motion" setting (prefers-reduced-motion on web). */
function useReduceMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((value) => mounted && setReduced(value))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduced);
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
