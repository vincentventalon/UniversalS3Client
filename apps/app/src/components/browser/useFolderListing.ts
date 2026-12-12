import { useCallback, useEffect, useRef, useState } from 'react';
import { listBucketObjects } from '../../services/s3Service';
import type { S3Object, S3Provider } from '../../types';

export type ListingStatus = 'loading' | 'ready' | 'error';

interface ListingState {
  /** Folder these items belong to. */
  path: string;
  items: S3Object[];
  status: ListingStatus;
  error: unknown;
  refreshing: boolean;
  retrying: boolean;
}

export interface FolderListing {
  items: S3Object[];
  status: ListingStatus;
  error: unknown;
  /** Pull-to-refresh in progress. */
  refreshing: boolean;
  /** "Try Again" in progress on the error screen. */
  retrying: boolean;
  /** Pull to refresh: resolves with the error if it failed (the stale list stays on screen). */
  refresh: () => Promise<unknown>;
  /** Background reload after a change (no spinner). */
  reload: () => Promise<unknown>;
  /** Retry after a failed first load. */
  retry: () => Promise<unknown>;
  /** Forget the cached listing of a folder (it changed while it was not on screen). */
  invalidate: (path: string) => void;
}

/**
 * Lists one folder of a bucket. Folders already visited show instantly from a
 * per-session cache and refresh in the background; responses for a folder the
 * user already left are ignored (no flash of the wrong folder).
 */
export function useFolderListing(provider: S3Provider, bucketName: string, path: string): FolderListing {
  const cache = useRef(new Map<string, S3Object[]>());
  const cacheKey = useCallback((p: string) => `${provider.id}|${bucketName}|${p}`, [provider.id, bucketName]);
  const [state, setState] = useState<ListingState>(() => ({
    path,
    items: [],
    status: 'loading',
    error: null,
    refreshing: false,
    retrying: false,
  }));
  const requestRef = useRef(0);
  const pathRef = useRef(path);
  pathRef.current = path;

  const load = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' | 'retry', target: string): Promise<unknown> => {
      const id = ++requestRef.current;
      if (mode === 'refresh') setState((s) => ({ ...s, refreshing: true }));
      if (mode === 'retry') setState((s) => ({ ...s, retrying: true }));
      try {
        const items = await listBucketObjects(provider, bucketName, target);
        cache.current.set(cacheKey(target), items);
        if (id === requestRef.current) {
          setState({ path: target, items, status: 'ready', error: null, refreshing: false, retrying: false });
        }
        return null;
      } catch (error) {
        if (id === requestRef.current) {
          setState((s) =>
            (mode === 'silent' || mode === 'refresh') && s.status === 'ready' && s.path === target
              ? { ...s, refreshing: false } // keep the list on screen; the caller reports the failure
              : { path: target, items: [], status: 'error', error, refreshing: false, retrying: false }
          );
        }
        return error ?? new Error('Unknown error');
      }
    },
    [provider, bucketName, cacheKey]
  );

  useEffect(() => {
    const cached = cache.current.get(cacheKey(path));
    setState({
      path,
      items: cached ?? [],
      status: cached ? 'ready' : 'loading',
      error: null,
      refreshing: false,
      retrying: false,
    });
    load(cached ? 'silent' : 'initial', path);
  }, [path, load, cacheKey]);

  const refresh = useCallback(() => load('refresh', pathRef.current), [load]);
  const reload = useCallback(() => load('silent', pathRef.current), [load]);
  const retry = useCallback(() => load('retry', pathRef.current), [load]);
  const invalidate = useCallback((p: string) => cache.current.delete(cacheKey(p)), [cacheKey]);

  // The first render after a path change still holds the previous folder: never show it.
  if (state.path !== path) {
    const cached = cache.current.get(cacheKey(path));
    return {
      items: cached ?? [],
      status: cached ? 'ready' : 'loading',
      error: null,
      refreshing: false,
      retrying: false,
      refresh,
      reload,
      retry,
      invalidate,
    };
  }
  return {
    items: state.items,
    status: state.status,
    error: state.error,
    refreshing: state.refreshing,
    retrying: state.retrying,
    refresh,
    reload,
    retry,
    invalidate,
  };
}
