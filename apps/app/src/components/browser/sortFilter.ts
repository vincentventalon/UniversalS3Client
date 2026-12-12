import { getFileKind } from '../../ui/fileKind';
import { getFileExtension } from '../../utils/fileUtils';
import type { SortKey, SortOrder } from './types';

interface Sortable {
  name: string;
  isFolder: boolean;
  size: number;
  lastModified: Date | null;
}

/** Natural, case- and accent-insensitive order: "file-2" before "file-10", "été" next to "ete". */
const collator =
  typeof Intl !== 'undefined' && typeof Intl.Collator === 'function'
    ? new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
    : null;

export function compareNames(a: string, b: string): number {
  const primary = collator ? collator.compare(a, b) : a.toLowerCase() < b.toLowerCase() ? -1 : a > b ? 1 : 0;
  // Stable tie-break so "Readme" and "README" keep a fixed order.
  return primary !== 0 ? primary : a < b ? -1 : a > b ? 1 : 0;
}

/** The direction each sort starts with (what people expect on the first tap). */
export const DEFAULT_ASCENDING: Record<SortKey, boolean> = {
  name: true,
  date: false, // newest first
  size: false, // largest first
  kind: true,
};

function time(d: Date | null): number {
  return d ? d.getTime() : 0;
}

/** Folders always come first (sorted by name unless sorting by date), then files by the chosen key. */
export function compareItems(a: Sortable, b: Sortable, order: SortOrder): number {
  if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
  const dir = order.ascending ? 1 : -1;
  let result = 0;
  switch (order.key) {
    case 'date':
      result = time(a.lastModified) - time(b.lastModified);
      break;
    case 'size':
      // Folder sizes are unknown (0): keep them by name.
      result = a.isFolder ? 0 : a.size - b.size;
      break;
    case 'kind': {
      const ka = a.isFolder ? '' : `${getFileKind(a.name)}${getFileExtension(a.name)}`;
      const kb = b.isFolder ? '' : `${getFileKind(b.name)}${getFileExtension(b.name)}`;
      result = ka < kb ? -1 : ka > kb ? 1 : 0;
      break;
    }
    default:
      result = 0;
  }
  if (result !== 0) return result * dir;
  // Ties (and the name sort itself): by name, in the chosen direction only for the name sort.
  return compareNames(a.name, b.name) * (order.key === 'name' ? dir : 1);
}

export function sortItems<T extends Sortable>(items: readonly T[], order: SortOrder): T[] {
  return [...items].sort((a, b) => compareItems(a, b, order));
}

/** Lowercase without accents, so "ete" finds "été". */
export function normalizeForSearch(value: string): string {
  const lower = value.toLowerCase();
  return typeof lower.normalize === 'function' ? lower.normalize('NFD').replace(/[̀-ͯ]/g, '') : lower;
}

/** Items whose name contains every word of the query (any order). */
export function filterItems<T extends { name: string }>(items: readonly T[], query: string): readonly T[] {
  const words = normalizeForSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return items;
  return items.filter((item) => {
    const name = normalizeForSearch(item.name);
    return words.every((word) => name.includes(word));
  });
}

/** Choosing the current key again flips the direction; a new key starts in its natural direction. */
export function nextSortOrder(current: SortOrder, key: SortKey): SortOrder {
  if (current.key === key) return { key, ascending: !current.ascending };
  return { key, ascending: DEFAULT_ASCENDING[key] };
}

export const SORT_LABELS: Record<SortKey, string> = {
  name: 'Name',
  date: 'Date',
  size: 'Size',
  kind: 'Kind',
};

/** "A to Z", "Newest first"… for the sort menu. */
export function describeDirection(order: SortOrder): string {
  switch (order.key) {
    case 'name':
      return order.ascending ? 'A to Z' : 'Z to A';
    case 'date':
      return order.ascending ? 'Oldest first' : 'Newest first';
    case 'size':
      return order.ascending ? 'Smallest first' : 'Largest first';
    default:
      return order.ascending ? 'A to Z' : 'Z to A';
  }
}
