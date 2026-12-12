// Validation for new folder and rename prompts. Messages are shown under the field, so they say what to do.

/** S3 keys are at most 1024 bytes of UTF-8. */
export const MAX_KEY_BYTES = 1024;

export function utf8Length(value: string): number {
  let bytes = 0;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export interface NameValidationContext {
  /** Names already used in the folder (files and folders). */
  siblings: Iterable<string>;
  /** Prefix of the folder the name lives in ('' at the root). */
  folder: string;
  isFolder: boolean;
  /** Current name when renaming: keeping it is allowed (the rename is then a no-op). */
  currentName?: string;
}

export function validateName(value: string, ctx: NameValidationContext): string | null {
  if (value.trim().length === 0) return ctx.isFolder ? 'Enter a folder name.' : 'Enter a name.';
  if (value.includes('/')) return 'A name can’t contain “/”.';
  if (value === '.' || value === '..') return '“.” and “..” can’t be used as names.';
  if (value !== value.trim()) return 'Remove the space at the start or end.';
  if (/[\u0000-\u001f\u007f]/.test(value)) return 'A name can’t contain control characters.';
  if (ctx.currentName !== undefined && value === ctx.currentName) return null;
  for (const sibling of ctx.siblings) {
    if (sibling === value) return `An item named “${value}” already exists here.`;
  }
  const keyBytes = utf8Length(`${ctx.folder}${value}${ctx.isFolder ? '/' : ''}`);
  if (keyBytes > MAX_KEY_BYTES) return 'This name is too long for S3 (1024 bytes with its folder path).';
  return null;
}
