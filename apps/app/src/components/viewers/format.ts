/**
 * Pure formatting helpers for the object details screen and the viewers.
 * No React, no I/O: unit-tested in __tests__/format.test.ts.
 */
import { getFileExtension } from '../../utils/fileUtils';

const UNITS = ['KB', 'MB', 'GB', 'TB', 'PB'];

/**
 * "Zero bytes", "1 byte", "999 bytes", "2.2 KB", "42 KB", "1.5 GB": binary units,
 * one decimal under 10 (same rules as the file browser, so sizes match across screens).
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes === 0) return 'Zero bytes';
  if (bytes === 1) return '1 byte';
  if (bytes < 1024) return `${Math.round(bytes)} bytes`;
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  let rounded = value < 10 ? Math.round(value * 10) / 10 : Math.round(value);
  // 1023.6 KB rounds to 1024 KB: promote to the next unit.
  if (rounded >= 1024 && unit < UNITS.length - 1) {
    rounded = 1;
    unit += 1;
  }
  return `${rounded} ${UNITS[unit]}`;
}

/** Exact byte count with thousands separators: "4,213 bytes". */
export function formatExactBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  const grouped = Math.round(bytes)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${grouped} ${bytes === 1 ? 'byte' : 'bytes'}`;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function timeOf(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/**
 * Friendly date: "Just now", "5 min ago", "Today at 14:32", "Yesterday at 09:10",
 * "Tuesday at 09:10" (within the last week), "12 Mar" (this year), "12 Mar 2024".
 */
export function formatFriendlyDate(date: Date | null | undefined, now: Date = new Date()): string {
  if (!date || Number.isNaN(date.getTime())) return 'Unknown';
  const diffMs = now.getTime() - date.getTime();
  if (diffMs >= 0 && diffMs < 60_000) return 'Just now';
  if (diffMs >= 0 && diffMs < 60 * 60_000) return `${Math.floor(diffMs / 60_000)} min ago`;
  if (sameDay(date, now)) return `Today at ${timeOf(date)}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return `Yesterday at ${timeOf(date)}`;
  if (diffMs > 0 && diffMs < 6 * 24 * 60 * 60_000) {
    return `${date.toLocaleDateString(undefined, { weekday: 'long' })} at ${timeOf(date)}`;
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Exact local date and time with seconds and the time zone: "12 Dec 2026, 14:32:05 GMT+1". */
export function formatExactDate(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });
}

export interface LinkExpiryOption {
  seconds: number;
  label: string;
}

/** Presigned URL lifetimes offered to people. 7 days is the SigV4 maximum. */
export const LINK_EXPIRY_OPTIONS: LinkExpiryOption[] = [
  { seconds: 60 * 60, label: '1 hour' },
  { seconds: 24 * 60 * 60, label: '1 day' },
  { seconds: 7 * 24 * 60 * 60, label: '7 days' },
];

export const DEFAULT_LINK_EXPIRY = LINK_EXPIRY_OPTIONS[1].seconds;

export function expiryLabel(seconds: number): string {
  return LINK_EXPIRY_OPTIONS.find((o) => o.seconds === seconds)?.label ?? `${Math.round(seconds / 60)} min`;
}

/** "until 14:32 today", "until tomorrow at 14:32", "until 19 Dec at 14:32". */
export function formatExpiry(seconds: number, now: Date = new Date()): string {
  const end = new Date(now.getTime() + seconds * 1000);
  if (sameDay(end, now)) return `until ${timeOf(end)} today`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (sameDay(end, tomorrow)) return `until tomorrow at ${timeOf(end)}`;
  return `until ${end.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} at ${timeOf(end)}`;
}

const KIND_NAMES: Record<string, string> = {
  '.png': 'PNG image',
  '.jpg': 'JPEG image',
  '.jpeg': 'JPEG image',
  '.gif': 'GIF image',
  '.webp': 'WebP image',
  '.heic': 'HEIC image',
  '.heif': 'HEIF image',
  '.svg': 'SVG image',
  '.bmp': 'BMP image',
  '.tif': 'TIFF image',
  '.tiff': 'TIFF image',
  '.ico': 'Icon',
  '.pdf': 'PDF document',
  '.csv': 'CSV spreadsheet',
  '.tsv': 'TSV spreadsheet',
  '.json': 'JSON',
  '.yaml': 'YAML',
  '.yml': 'YAML',
  '.txt': 'Plain text',
  '.md': 'Markdown',
  '.log': 'Log file',
  '.xml': 'XML',
  '.html': 'HTML',
  '.css': 'CSS',
  '.js': 'JavaScript',
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.jsx': 'JavaScript',
  '.py': 'Python',
  '.sh': 'Shell script',
  '.zip': 'ZIP archive',
  '.gz': 'Gzip archive',
  '.tar': 'Tar archive',
  '.mp4': 'MPEG-4 video',
  '.mov': 'QuickTime video',
  '.mp3': 'MP3 audio',
  '.m4a': 'AAC audio',
  '.wav': 'WAV audio',
};

/** Human kind for a file name: "PNG image", "JSON", "ZIP archive"; falls back to "XYZ file" / "File". */
export function describeKind(name: string): string {
  const ext = getFileExtension(name);
  if (!ext) return 'File';
  return KIND_NAMES[ext] ?? `${ext.slice(1).toUpperCase()} file`;
}

const CONTENT_TYPES: Record<string, string> = {
  '.json': 'application/json',
  '.yaml': 'application/x-yaml',
  '.yml': 'application/x-yaml',
  '.csv': 'text/csv',
  '.tsv': 'text/tab-separated-values',
  '.txt': 'text/plain',
  '.log': 'text/plain',
  '.md': 'text/markdown',
  '.xml': 'application/xml',
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.ts': 'text/plain',
  '.sh': 'text/x-sh',
};

/** Content-Type to keep when saving an edited text file (used only when the original one is unknown). */
export function guessContentType(name: string): string {
  return CONTENT_TYPES[getFileExtension(name)] ?? 'text/plain';
}

/** Parent folder label for a key: "photos" for "photos/a.png", the bucket for a root object. */
export function parentFolderName(key: string, bucketName: string): string {
  const parts = key.split('/').filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 2] : bucketName;
}

/** "photos/2024/" for "photos/2024/a.png", "" for a root key. */
export function parentPrefix(key: string): string {
  const slash = key.lastIndexOf('/');
  return slash >= 0 ? key.slice(0, slash + 1) : '';
}

/** URL-encodes each path segment of a key, slashes kept: "a b/été.pdf" → "a%20b/%C3%A9t%C3%A9.pdf". */
export function encodeKeyForUrl(key: string): string {
  return key.split('/').map(encodeURIComponent).join('/');
}

/** Rename validation: returns a message, or null when the name is usable. */
export function validateFileName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return 'Enter a name.';
  if (trimmed.includes('/')) return 'A name can’t contain “/”.';
  if (trimmed === '.' || trimmed === '..') return 'Choose another name.';
  if (trimmed.length > 1024) return 'This name is too long.';
  return null;
}
