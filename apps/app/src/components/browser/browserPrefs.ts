import { useCallback, useSyncExternalStore } from 'react';
import type { SortOrder, ViewMode } from './types';

/**
 * View preferences shared by every bucket for the app session (view mode, sort,
 * grid names). Kept in memory: the app has no non-secret persistent store.
 */
export interface BrowserPrefs {
  viewMode: ViewMode;
  sort: SortOrder;
  showNamesInGrid: boolean;
}

let prefs: BrowserPrefs = {
  viewMode: 'list',
  sort: { key: 'name', ascending: true },
  showNamesInGrid: true,
};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return prefs;
}

export function setBrowserPrefs(patch: Partial<BrowserPrefs>) {
  prefs = { ...prefs, ...patch };
  listeners.forEach((l) => l());
}

export function useBrowserPrefs(): [BrowserPrefs, (patch: Partial<BrowserPrefs>) => void] {
  const value = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const update = useCallback((patch: Partial<BrowserPrefs>) => setBrowserPrefs(patch), []);
  return [value, update];
}
