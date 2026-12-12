// Display strings for the file browser.

const UNITS = ['KB', 'MB', 'GB', 'TB', 'PB'];

/** 0 → "Zero bytes", 512 → "512 bytes", 1536 → "1.5 KB", 15 MB → "15 MB" (binary units, like the old app). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Zero bytes';
  if (bytes === 1) return '1 byte';
  if (bytes < 1024) return `${Math.round(bytes)} bytes`;
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  const rounded = value < 10 ? Math.round(value * 10) / 10 : Math.round(value);
  return `${rounded} ${UNITS[unit]}`;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "Today, 14:03", "Yesterday, 09:12", "3 Dec", "3 Dec 2024" (system locale). */
export function formatShortDate(date: Date | null, now: Date = new Date(), locale?: string): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  if (sameDay(date, now)) return `Today, ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return `Yesterday, ${time}`;
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** Full date and time, for the action sheet header. */
export function formatLongDate(date: Date | null, locale?: string): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count.toLocaleString()} ${count === 1 ? singular : pluralForm}`;
}

/**
 * Title and message of the delete confirmation, naming exactly what goes.
 * `folderFiles`: files inside the selected folders (null while counting or if counting failed).
 */
export function deleteConfirmation(
  items: readonly { name: string; isFolder: boolean }[],
  folderFiles: { files: number; capped: boolean } | null
): { title: string; message: string } {
  const folders = items.filter((i) => i.isFolder).length;
  const inside = folderFiles
    ? folderFiles.capped
      ? 'more than 1,000 files'
      : plural(folderFiles.files, 'file')
    : null;
  const irreversible = 'This can’t be undone.';
  if (items.length === 1) {
    const item = items[0];
    const title = `Delete “${item.name}”?`;
    if (!item.isFolder) return { title, message: `This file will be permanently deleted. ${irreversible}` };
    if (folderFiles && folderFiles.files === 0 && !folderFiles.capped) {
      return { title, message: `This folder is empty. It will be permanently deleted.` };
    }
    return {
      title,
      message: inside
        ? `This folder and the ${inside} in it will be permanently deleted. ${irreversible}`
        : `This folder and everything in it will be permanently deleted. ${irreversible}`,
    };
  }
  const title = `Delete ${plural(items.length, 'item')}?`;
  const what = capitalize(describeItems(items));
  if (folders === 0) return { title, message: `${what} will be permanently deleted. ${irreversible}` };
  const them = folders === 1 ? 'it' : 'them';
  const contents = !folderFiles
    ? ` (with everything inside ${them})`
    : folderFiles.files > 0 || folderFiles.capped
      ? ` (with the ${inside} inside ${them})`
      : '';
  return { title, message: `${what}${contents} will be permanently deleted. ${irreversible}` };
}

function capitalize(text: string) {
  return text.length > 0 && /[a-z]/.test(text.charAt(0)) ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** “photo.jpg” · 3 files · 2 folders · 2 files and 1 folder. */
export function describeItems(items: readonly { name: string; isFolder: boolean }[]): string {
  if (items.length === 1) return `“${items[0].name}”`;
  const folders = items.filter((i) => i.isFolder).length;
  const files = items.length - folders;
  if (folders === 0) return plural(files, 'file');
  if (files === 0) return plural(folders, 'folder');
  return `${plural(files, 'file')} and ${plural(folders, 'folder')}`;
}
