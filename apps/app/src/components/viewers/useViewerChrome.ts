import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useState } from 'react';
import { useDialog, useToast } from '../../ui';
import { formatBytes } from './format';

/** Text larger than this is not offered for editing (a TextInput with megabytes of text freezes). */
export const EDIT_LIMIT_BYTES = 1024 * 1024;

/** Current-match navigation for a list of matches: wraps around, resets when the matches change. */
export function useMatchCursor(total: number, resetKey: unknown) {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    setCurrent(0);
  }, [resetKey]);
  const next = useCallback(() => setCurrent((c) => (total === 0 ? 0 : (c + 1) % total)), [total]);
  const previous = useCallback(() => setCurrent((c) => (total === 0 ? 0 : (c - 1 + total) % total)), [total]);
  return { current: Math.min(current, Math.max(0, total - 1)), next, previous };
}

/** Copy helper with the right toast, shared by the viewers. */
export function useCopy() {
  const toast = useToast();
  return useCallback(
    async (text: string, what: string) => {
      try {
        await Clipboard.setStringAsync(text);
        toast.success(`${what} copied`);
      } catch {
        toast.error(`Couldn’t copy the ${what.toLowerCase()}.`);
      }
    },
    [toast]
  );
}

/**
 * Edit session plumbing shared by every viewer: entering, discarding with a
 * confirmation when there are changes, saving with a toast.
 */
export function useEditSession({
  name,
  dirty,
  save,
  onDone,
}: {
  name: string;
  dirty: boolean;
  save: () => Promise<void>;
  onDone: () => void;
}) {
  const dialog = useDialog();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const cancel = useCallback(async () => {
    if (dirty) {
      const discard = await dialog.confirm({
        title: 'Discard your changes?',
        message: `Your edits to “${name}” haven’t been saved.`,
        confirmLabel: 'Discard',
        cancelLabel: 'Keep Editing',
        destructive: true,
      });
      if (!discard) return;
    }
    onDone();
  }, [dirty, dialog, name, onDone]);

  const commit = useCallback(async () => {
    setSaving(true);
    try {
      await save();
      toast.success(`Saved “${name}”`);
      onDone();
    } catch (e) {
      const reason = e instanceof Error && e.message ? ` (${e.message})` : '';
      toast.error(`Couldn’t save “${name}”${reason}. Your changes are still here.`);
    } finally {
      setSaving(false);
    }
  }, [save, toast, name, onDone]);

  return { saving, cancel, commit };
}

export function editDisabledReason(partial: boolean, size: number): string | null {
  if (partial) return 'Load the whole file to edit it.';
  if (size > EDIT_LIMIT_BYTES) return `Editing is available for files up to ${formatBytes(EDIT_LIMIT_BYTES)}.`;
  return null;
}
