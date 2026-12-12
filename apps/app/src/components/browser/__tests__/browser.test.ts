import type { S3Object } from '../../../types';
import { describeS3Error } from '../errors';
import { deleteConfirmation, describeItems, formatBytes, formatShortDate } from '../format';
import { MAX_KEY_BYTES, utf8Length, validateName } from '../nameValidation';
import {
  breadcrumbSegments,
  childKey,
  folderName,
  isSameOrInside,
  normalizePath,
  parentPath,
  splitName,
  toS3Uri,
  uniqueName,
} from '../paths';
import { applyPending, PendingOp } from '../pending';
import { photoName } from '../pickers';
import { compareNames, filterItems, nextSortOrder, sortItems } from '../sortFilter';

jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-image-picker', () => ({}));

function obj(name: string, extra: Partial<S3Object> = {}): S3Object {
  const isFolder = extra.isFolder ?? false;
  const key = extra.key ?? `${name}${isFolder ? '/' : ''}`;
  return { key, name, isFolder, size: 0, lastModified: null, fullPath: key, ...extra };
}

describe('paths', () => {
  it('walks up and names folders', () => {
    expect(parentPath('a/b/c/')).toBe('a/b/');
    expect(parentPath('a/')).toBe('');
    expect(parentPath('')).toBe('');
    expect(folderName('a/b/')).toBe('b');
    expect(folderName('')).toBe('');
    expect(normalizePath('/a//b')).toBe('a/b/');
    expect(normalizePath('')).toBe('');
  });

  it('builds breadcrumbs from the bucket root', () => {
    expect(breadcrumbSegments('bucket', 'deep/level1/')).toEqual([
      { key: '', label: 'bucket' },
      { key: 'deep/', label: 'deep' },
      { key: 'deep/level1/', label: 'level1' },
    ]);
    expect(breadcrumbSegments('bucket', '')).toEqual([{ key: '', label: 'bucket' }]);
  });

  it('builds keys and s3 URIs', () => {
    expect(childKey('a/', 'f.txt', false)).toBe('a/f.txt');
    expect(childKey('', 'dir', true)).toBe('dir/');
    expect(toS3Uri('b', 'a/f.txt')).toBe('s3://b/a/f.txt');
    expect(toS3Uri('b', '')).toBe('s3://b/');
  });

  it('splits names without breaking dotfiles', () => {
    expect(splitName('report.final.pdf')).toEqual({ base: 'report.final', ext: '.pdf' });
    expect(splitName('.env')).toEqual({ base: '.env', ext: '' });
    expect(splitName('README')).toEqual({ base: 'README', ext: '' });
    expect(splitName('trailing.')).toEqual({ base: 'trailing.', ext: '' });
  });

  it('finds a free name, Finder style', () => {
    const taken = new Set(['a.pdf', 'a copy.pdf', 'photos', 'b.txt', 'b 2.txt']);
    expect(uniqueName('new.pdf', taken)).toBe('new.pdf');
    expect(uniqueName('a.pdf', taken)).toBe('a copy 2.pdf');
    expect(uniqueName('photos', taken, { isFolder: true })).toBe('photos copy');
    expect(uniqueName('b.txt', taken, { style: 'number' })).toBe('b 3.txt');
    // A folder name with a dot keeps it whole.
    expect(uniqueName('v1.2', new Set(['v1.2']), { isFolder: true })).toBe('v1.2 copy');
  });

  it('detects pasting a folder into itself', () => {
    expect(isSameOrInside('a/', 'a/')).toBe(true);
    expect(isSameOrInside('a/', 'a/b/')).toBe(true);
    expect(isSameOrInside('a/', 'ab/')).toBe(false);
    expect(isSameOrInside('a/', '')).toBe(false);
  });
});

describe('name validation', () => {
  const ctx = { siblings: ['photos', 'notes.txt'], folder: 'docs/', isFolder: false };

  it('rejects empty, slashes, dots, padding and control characters', () => {
    expect(validateName('', ctx)).toMatch(/Enter a name/);
    expect(validateName('   ', { ...ctx, isFolder: true })).toMatch(/folder name/);
    expect(validateName('a/b', ctx)).toMatch(/“\/”/);
    expect(validateName('..', ctx)).toMatch(/can’t be used/);
    expect(validateName(' a', ctx)).toMatch(/space/);
    expect(validateName('a\tb', ctx)).toMatch(/control/);
  });

  it('rejects duplicates but allows keeping the current name', () => {
    expect(validateName('photos', ctx)).toMatch(/already exists/);
    expect(validateName('notes.txt', { ...ctx, currentName: 'notes.txt' })).toBeNull();
    expect(validateName('Photos', ctx)).toBeNull(); // S3 keys are case-sensitive
  });

  it('accepts unicode and enforces the 1024-byte key limit', () => {
    expect(validateName('été 🌞 — rapport.pdf', ctx)).toBeNull();
    expect(utf8Length('é🌞')).toBe(6);
    expect(validateName('x'.repeat(MAX_KEY_BYTES), ctx)).toMatch(/too long/);
    expect(validateName('x'.repeat(MAX_KEY_BYTES - 'docs/'.length), ctx)).toBeNull();
  });
});

describe('sort and filter', () => {
  const items = [
    obj('file-10.txt', { size: 10, lastModified: new Date(2026, 0, 3) }),
    obj('File-2.txt', { size: 30, lastModified: new Date(2026, 0, 1) }),
    obj('zeta', { isFolder: true }),
    obj('alpha', { isFolder: true }),
    obj('été.pdf', { size: 20, lastModified: new Date(2026, 0, 2) }),
  ];

  it('keeps folders first and sorts names naturally', () => {
    const names = sortItems(items, { key: 'name', ascending: true }).map((i) => i.name);
    expect(names).toEqual(['alpha', 'zeta', 'été.pdf', 'File-2.txt', 'file-10.txt']);
    const reversed = sortItems(items, { key: 'name', ascending: false }).map((i) => i.name);
    expect(reversed.slice(0, 2)).toEqual(['zeta', 'alpha']);
    expect(compareNames('file-2', 'file-10')).toBeLessThan(0);
  });

  it('sorts files by date and size, folders stay on top', () => {
    expect(sortItems(items, { key: 'date', ascending: false }).map((i) => i.name)).toEqual([
      'alpha',
      'zeta',
      'file-10.txt',
      'été.pdf',
      'File-2.txt',
    ]);
    expect(
      sortItems(items, { key: 'size', ascending: false })
        .map((i) => i.name)
        .slice(2)
    ).toEqual(['File-2.txt', 'été.pdf', 'file-10.txt']);
  });

  it('flips direction on the same key, uses natural direction on a new one', () => {
    expect(nextSortOrder({ key: 'name', ascending: true }, 'name')).toEqual({ key: 'name', ascending: false });
    expect(nextSortOrder({ key: 'name', ascending: true }, 'date')).toEqual({ key: 'date', ascending: false });
    expect(nextSortOrder({ key: 'date', ascending: false }, 'size')).toEqual({ key: 'size', ascending: false });
  });

  it('filters ignoring case, accents and word order', () => {
    expect(filterItems(items, 'ETE').map((i) => i.name)).toEqual(['été.pdf']);
    expect(filterItems(items, 'txt file').map((i) => i.name)).toEqual(['file-10.txt', 'File-2.txt']);
    expect(filterItems(items, '  ')).toHaveLength(items.length);
    expect(filterItems(items, 'nope')).toHaveLength(0);
  });
});

describe('format', () => {
  it('formats sizes', () => {
    expect(formatBytes(0)).toBe('Zero bytes');
    expect(formatBytes(1)).toBe('1 byte');
    expect(formatBytes(512)).toBe('512 bytes');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(15 * 1024 * 1024)).toBe('15 MB');
    expect(formatBytes(3.25 * 1024 ** 3)).toBe('3.3 GB');
  });

  it('formats dates relative to now', () => {
    const now = new Date(2026, 11, 12, 15, 0);
    expect(formatShortDate(new Date(2026, 11, 12, 9, 5), now)).toMatch(/^Today, /);
    expect(formatShortDate(new Date(2026, 11, 11, 9, 5), now)).toMatch(/^Yesterday, /);
    expect(formatShortDate(new Date(2025, 0, 3), now)).toMatch(/2025/);
    expect(formatShortDate(null, now)).toBe('');
  });

  it('describes a selection', () => {
    expect(describeItems([obj('a.jpg')])).toBe('“a.jpg”');
    expect(describeItems([obj('a'), obj('b')])).toBe('2 files');
    expect(describeItems([obj('a', { isFolder: true }), obj('b', { isFolder: true })])).toBe('2 folders');
    expect(describeItems([obj('a'), obj('b'), obj('c', { isFolder: true })])).toBe('2 files and 1 folder');
  });

  it('says exactly what a delete removes', () => {
    expect(deleteConfirmation([obj('a.txt')], null)).toEqual({
      title: 'Delete “a.txt”?',
      message: 'This file will be permanently deleted. This can’t be undone.',
    });
    const folder = obj('photos', { isFolder: true });
    expect(deleteConfirmation([folder], null).message).toMatch(/everything in it/);
    expect(deleteConfirmation([folder], { files: 14, capped: false }).message).toMatch(/the 14 files in it/);
    expect(deleteConfirmation([folder], { files: 0, capped: false }).message).toMatch(/empty/);
    expect(deleteConfirmation([folder], { files: 1000, capped: true }).message).toMatch(/more than 1,000 files/);
    const many = deleteConfirmation([obj('a'), obj('b'), folder], { files: 14, capped: false });
    expect(many.title).toBe('Delete 3 items?');
    expect(many.message).toBe(
      '2 files and 1 folder (with the 14 files inside it) will be permanently deleted. This can’t be undone.'
    );
  });
});

describe('pending overlays', () => {
  const listing = [obj('a.txt', { size: 1 }), obj('b.txt', { size: 2 })];

  it('adds, hides and marks busy items of the same folder only', () => {
    const ops: PendingOp[] = [
      { id: '1', type: 'busy', folder: '', key: 'a.txt', label: 'Deleting…' },
      { id: '2', type: 'hide', folder: '', key: 'b.txt' },
      { id: '3', type: 'add', folder: '', item: obj('c.txt'), label: 'Uploading… 40%', progress: 0.4 },
      { id: '4', type: 'add', folder: 'other/', item: obj('x.txt', { key: 'other/x.txt' }), label: 'Copying…' },
    ];
    const result = applyPending(listing, ops, '');
    expect(result.map((i) => [i.name, i.pending?.label])).toEqual([
      ['a.txt', 'Deleting…'],
      ['c.txt', 'Uploading… 40%'],
    ]);
  });

  it('keeps one row when an upload replaces an object, and shows settled items as normal rows', () => {
    const replacing = applyPending(
      listing,
      [{ id: '1', type: 'add', folder: '', item: obj('a.txt', { size: 9 }), label: 'Uploading…' }],
      ''
    );
    expect(replacing).toHaveLength(2);
    expect(replacing[0]).toMatchObject({ name: 'a.txt', size: 9, pending: { label: 'Uploading…' } });
    const settled = applyPending(
      listing,
      [{ id: '1', type: 'add', folder: '', item: obj('new.txt'), label: 'Uploading…', settled: true }],
      ''
    );
    expect(settled[2].pending).toBeUndefined();
    expect(applyPending(listing, [], '')).toBe(listing);
  });
});

describe('errors', () => {
  it('explains credentials, missing buckets and network failures in plain words', () => {
    expect(describeS3Error({ name: 'InvalidAccessKeyId', $metadata: { httpStatusCode: 403 } }).kind).toBe('auth');
    expect(describeS3Error({ name: 'SignatureDoesNotMatch' }).title).toBe('Access denied');
    expect(describeS3Error({ name: 'NoSuchBucket' }, 'my-bucket').message).toMatch(/“my-bucket”/);
    expect(describeS3Error(new TypeError('Network request failed')).kind).toBe('network');
    expect(describeS3Error(new TypeError('Failed to fetch')).icon).toBe('wifi-off');
    expect(describeS3Error({ name: 'NoSuchKey' }).reason).toBe('no longer exists');
    const odd = describeS3Error(new Error('Something odd.'));
    expect(odd.kind).toBe('other');
    expect(odd.reason).toBe('Something odd');
    expect(
      describeS3Error(new TypeError("Failed to construct 'Headers': String contains non ISO-8859-1 code point.")).title
    ).toBe('Name not supported');
  });
});

describe('photo names', () => {
  it('keeps the original name with the exported extension', () => {
    expect(photoName({ uri: 'file:///cache/ABC.jpg', fileName: 'IMG_1234.HEIC' }, 0)).toBe('IMG_1234.jpg');
    expect(photoName({ uri: 'blob:http://x/123', fileName: 'shot.png', mimeType: 'image/png' }, 0)).toBe('shot.png');
    const now = new Date('2026-12-12T14:03:09Z');
    expect(photoName({ uri: 'file:///cache/E1.jpeg' }, 2, now)).toBe('photo-20261212-140309-3.jpeg');
    expect(photoName({ uri: 'data:image/png;base64,AAA', mimeType: 'image/png' }, 0, now)).toBe(
      'photo-20261212-140309.png'
    );
  });
});
