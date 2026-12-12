import { useCallback, useMemo, useRef, useState } from 'react';
import type { IconName } from '../../ui';

/** A long-running batch shown as a ProgressBanner (uploads, copies, multi-deletes). */
export interface Activity {
  id: string;
  title: string;
  subtitle?: string;
  /** 0…1, undefined for indeterminate. */
  progress?: number;
  status: 'active' | 'success' | 'error';
  icon?: IconName;
  onCancel?: () => void;
  action?: { label: string; onPress: () => void };
}

export interface Activities {
  list: Activity[];
  start: (activity: Omit<Activity, 'id' | 'status'>) => string;
  update: (id: string, patch: Partial<Omit<Activity, 'id'>>) => void;
  /** Remove it (success is then reported by a toast). */
  finish: (id: string) => void;
  /** Keep it on screen in its error state until dismissed. */
  fail: (id: string, patch: Partial<Omit<Activity, 'id' | 'status'>>) => void;
}

export function useActivities(): Activities {
  const [list, setList] = useState<Activity[]>([]);
  const seq = useRef(0);

  const start = useCallback((activity: Omit<Activity, 'id' | 'status'>) => {
    const id = `a${++seq.current}`;
    setList((l) => [...l, { ...activity, id, status: 'active' }]);
    return id;
  }, []);
  const update = useCallback((id: string, patch: Partial<Omit<Activity, 'id'>>) => {
    setList((l) => l.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }, []);
  const finish = useCallback((id: string) => setList((l) => l.filter((a) => a.id !== id)), []);
  const fail = useCallback((id: string, patch: Partial<Omit<Activity, 'id' | 'status'>>) => {
    setList((l) => l.map((a) => (a.id === id ? { ...a, ...patch, status: 'error', onCancel: undefined } : a)));
  }, []);

  return useMemo(() => ({ list, start, update, finish, fail }), [list, start, update, finish, fail]);
}
