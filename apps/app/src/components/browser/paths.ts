// Pure helpers for S3 "folder" paths. A path is a key prefix: '' (bucket root) or 'a/b/' (always a trailing slash).

export interface PathSegment {
  /** Prefix to list for this level ('' for the bucket root). */
  key: string;
  label: string;
}

/** 'a/b/' -> ['a', 'b']. */
export function pathParts(path: string): string[] {
  return path.split('/').filter((part) => part !== '');
}

/** Normalises a prefix: no leading slash, one trailing slash, '' for the root. */
export function normalizePath(path: string): string {
  const parts = pathParts(path);
  return parts.length ? `${parts.join('/')}/` : '';
}

/** Parent prefix: 'a/b/' -> 'a/', 'a/' -> '', '' -> ''. */
export function parentPath(path: string): string {
  const parts = pathParts(path);
  return parts.length > 1 ? `${parts.slice(0, -1).join('/')}/` : '';
}

/** Last segment of a prefix ('' at the root). */
export function folderName(path: string): string {
  const parts = pathParts(path);
  return parts.length ? parts[parts.length - 1] : '';
}

/** Breadcrumb segments from the bucket root to the current folder. */
export function breadcrumbSegments(bucketName: string, path: string): PathSegment[] {
  const parts = pathParts(path);
  return [
    { key: '', label: bucketName },
    ...parts.map((label, index) => ({ key: `${parts.slice(0, index + 1).join('/')}/`, label })),
  ];
}

/** Key of a child of `folder`: a file key, or a folder prefix (trailing slash). */
export function childKey(folder: string, name: string, isFolder: boolean): string {
  return `${folder}${name}${isFolder ? '/' : ''}`;
}

/** s3://bucket/key, the form the AWS CLI and most tools accept. */
export function toS3Uri(bucketName: string, key: string): string {
  return `s3://${bucketName}/${key}`;
}

/** 'report.final.pdf' -> { base: 'report.final', ext: '.pdf' }. Dotfiles keep their name as the base. */
export function splitName(name: string): { base: string; ext: string } {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return { base: name, ext: '' };
  return { base: name.slice(0, dot), ext: name.slice(dot) };
}

/**
 * A name that is not in `taken`, Finder style.
 * style 'copy':   'a.pdf' -> 'a copy.pdf' -> 'a copy 2.pdf' (pasting next to the original)
 * style 'number': 'a.pdf' -> 'a 2.pdf' -> 'a 3.pdf'           ("Keep Both" on upload)
 */
export function uniqueName(
  name: string,
  taken: ReadonlySet<string>,
  { isFolder = false, style = 'copy' }: { isFolder?: boolean; style?: 'copy' | 'number' } = {}
): string {
  if (!taken.has(name)) return name;
  const { base, ext } = isFolder ? { base: name, ext: '' } : splitName(name);
  for (let n = style === 'copy' ? 1 : 2; n < 10000; n++) {
    const suffix = style === 'copy' ? (n === 1 ? ' copy' : ` copy ${n}`) : ` ${n}`;
    const candidate = `${base}${suffix}${ext}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base} ${Date.now()}${ext}`;
}

/** True when `path` is `folderKey` itself or one of its descendants (pasting a folder into itself). */
export function isSameOrInside(folderKey: string, path: string): boolean {
  return path === folderKey || path.startsWith(folderKey);
}
