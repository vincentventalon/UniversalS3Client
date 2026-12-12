import type { S3Object } from '../../types';
import type { BrowserItem } from './types';

/**
 * Optimistic overlays on top of a folder listing, so operations show up at once
 * (a dimmed row with "Uploading… 42%") and survive reloads until they finish.
 */
export type PendingOp =
  /** A new item that will exist once the operation succeeds (upload, paste, new folder, rename target). */
  | {
      id: string;
      type: 'add';
      folder: string;
      item: S3Object;
      label: string;
      progress?: number;
      /** Done on the server, waiting for the next listing: shown as a normal row. */
      settled?: boolean;
    }
  /** An existing item being worked on (delete). */
  | { id: string; type: 'busy'; folder: string; key: string; label: string; progress?: number }
  /** An existing item that should disappear now (rename source). */
  | { id: string; type: 'hide'; folder: string; key: string };

/** Merges a listing with the pending operations of the same folder. */
export function applyPending(items: readonly S3Object[], ops: readonly PendingOp[], folder: string): BrowserItem[] {
  const relevant = ops.filter((op) => op.folder === folder);
  if (relevant.length === 0) return items as BrowserItem[];

  const hidden = new Set<string>();
  const busy = new Map<string, { label: string; progress?: number }>();
  const adds = new Map<string, BrowserItem>();
  for (const op of relevant) {
    if (op.type === 'hide') hidden.add(op.key);
    else if (op.type === 'busy') busy.set(op.key, { label: op.label, progress: op.progress });
    else
      adds.set(
        op.item.key,
        op.settled ? { ...op.item } : { ...op.item, pending: { label: op.label, progress: op.progress } }
      );
  }

  const result: BrowserItem[] = [];
  for (const item of items) {
    if (hidden.has(item.key)) continue;
    const added = adds.get(item.key);
    if (added) {
      // Overwriting an existing object (upload with "Replace"): keep one row, show it busy.
      result.push(added);
      adds.delete(item.key);
      continue;
    }
    const state = busy.get(item.key);
    result.push(state ? { ...item, pending: state } : item);
  }
  adds.forEach((item) => result.push(item));
  return result;
}
