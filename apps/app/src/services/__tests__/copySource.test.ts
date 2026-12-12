// The AWS SDK does not load under Jest (ESM uuid); the helper under test is pure.
jest.mock('@aws-sdk/client-s3', () => ({}));
jest.mock('@aws-sdk/lib-storage', () => ({}));
jest.mock('@aws-sdk/s3-request-presigner', () => ({}));

import { buildCopySource } from '../s3Service';

describe('buildCopySource', () => {
  it('leaves plain ASCII keys untouched (the path proven on every provider)', () => {
    expect(buildCopySource('b', 'dir/my file (v2)+a.txt')).toBe('b/dir/my file (v2)+a.txt');
  });

  it('URL-encodes keys with non-ASCII characters and keeps the slashes', () => {
    expect(buildCopySource('b', 'dir/été — 🌞.txt')).toBe(`b/dir/${encodeURIComponent('été — 🌞.txt')}`);
  });
});
