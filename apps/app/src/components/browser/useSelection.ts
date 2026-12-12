import { useCallback, useEffect, useMemo, useState } from 'react';

export interface Selection {
  selecting: boolean;
  selected: ReadonlySet<string>;
  count: number;
  /** Enter selection mode, optionally with one key already selected. */
  begin: (key?: string) => void;
  /** Leave selection mode and clear it. */
  end: () => void;
  toggle: (key: string) => void;
  /** Select every given key (the visible, filtered items). */
  selectAll: (keys: readonly string[]) => void;
  clear: () => void;
}

/** Multi-select state. Keys that vanish from `availableKeys` (deleted, renamed) are dropped. */
export function useSelection(availableKeys: readonly string[]): Selection {
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    setSelected((current) => {
      if (current.size === 0) return current;
      const available = new Set(availableKeys);
      let changed = false;
      const next = new Set<string>();
      current.forEach((key) => {
        if (available.has(key)) next.add(key);
        else changed = true;
      });
      return changed ? next : current;
    });
  }, [availableKeys]);

  const begin = useCallback((key?: string) => {
    setSelecting(true);
    setSelected(key ? new Set([key]) : new Set());
  }, []);
  const end = useCallback(() => {
    setSelecting(false);
    setSelected(new Set());
  }, []);
  const toggle = useCallback((key: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);
  const selectAll = useCallback((keys: readonly string[]) => setSelected(new Set(keys)), []);
  const clear = useCallback(() => setSelected(new Set()), []);

  return useMemo(
    () => ({ selecting, selected, count: selected.size, begin, end, toggle, selectAll, clear }),
    [selecting, selected, begin, end, toggle, selectAll, clear]
  );
}
