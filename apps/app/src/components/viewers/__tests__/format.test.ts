import {
  describeKind,
  encodeKeyForUrl,
  expiryLabel,
  formatBytes,
  formatExactBytes,
  formatExpiry,
  formatFriendlyDate,
  guessContentType,
  parentFolderName,
  parentPrefix,
  validateFileName,
} from '../format';

describe('formatBytes', () => {
  it('matches the file browser rules', () => {
    expect(formatBytes(0)).toBe('Zero bytes');
    expect(formatBytes(1)).toBe('1 byte');
    expect(formatBytes(15)).toBe('15 bytes');
    expect(formatBytes(2278)).toBe('2.2 KB');
    expect(formatBytes(15520)).toBe('15 KB');
    expect(formatBytes(1536 * 1024)).toBe('1.5 MB');
    expect(formatBytes(1024 * 1024 - 1)).toBe('1 MB');
    expect(formatBytes(-1)).toBe('—');
  });
  it('gives the exact count with separators', () => {
    expect(formatExactBytes(15520)).toBe('15,520 bytes');
    expect(formatExactBytes(1)).toBe('1 byte');
    expect(formatExactBytes(1234567890)).toBe('1,234,567,890 bytes');
  });
});

describe('dates', () => {
  const now = new Date(2026, 11, 12, 14, 30, 0);
  it('is friendly for recent dates', () => {
    expect(formatFriendlyDate(new Date(2026, 11, 12, 14, 29, 30), now)).toBe('Just now');
    expect(formatFriendlyDate(new Date(2026, 11, 12, 14, 5, 0), now)).toBe('25 min ago');
    expect(formatFriendlyDate(new Date(2026, 11, 12, 9, 0, 0), now)).toMatch(/^Today at /);
    expect(formatFriendlyDate(new Date(2026, 11, 11, 9, 0, 0), now)).toMatch(/^Yesterday at /);
    expect(formatFriendlyDate(new Date(2026, 11, 9, 9, 0, 0), now)).toMatch(/ at /);
    expect(formatFriendlyDate(new Date(2025, 0, 3), now)).toMatch(/2025/);
    expect(formatFriendlyDate(null, now)).toBe('Unknown');
  });
  it('states when a link stops working', () => {
    expect(formatExpiry(3600, now)).toMatch(/^until .* today$/);
    expect(formatExpiry(86400, now)).toMatch(/^until tomorrow at /);
    expect(formatExpiry(7 * 86400, now)).toMatch(/^until .* at /);
    expect(expiryLabel(86400)).toBe('1 day');
  });
});

describe('names and keys', () => {
  it('describes kinds', () => {
    expect(describeKind('IMG_1000.png')).toBe('PNG image');
    expect(describeKind('data.parquet')).toBe('PARQUET file');
    expect(describeKind('Makefile')).toBe('File');
  });
  it('splits keys into folder and name', () => {
    expect(parentPrefix('photos/2024/a.png')).toBe('photos/2024/');
    expect(parentPrefix('a.png')).toBe('');
    expect(parentFolderName('photos/2024/a.png', 'bucket')).toBe('2024');
    expect(parentFolderName('a.png', 'bucket')).toBe('bucket');
  });
  it('URL-encodes keys segment by segment', () => {
    expect(encodeKeyForUrl('data/report final (v2) — été.pdf')).toBe(
      'data/report%20final%20(v2)%20%E2%80%94%20%C3%A9t%C3%A9.pdf'
    );
    expect(encodeKeyForUrl('plain/key.txt')).toBe('plain/key.txt');
  });
  it('validates new names', () => {
    expect(validateFileName('')).toMatch(/Enter a name/);
    expect(validateFileName('a/b')).toMatch(/“\/”/);
    expect(validateFileName('..')).toMatch(/another/);
    expect(validateFileName('ok name.txt')).toBeNull();
  });
  it('guesses a content type for saves', () => {
    expect(guessContentType('a.json')).toBe('application/json');
    expect(guessContentType('a.unknown')).toBe('text/plain');
  });
});
