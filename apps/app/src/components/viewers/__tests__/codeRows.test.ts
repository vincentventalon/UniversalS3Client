import { buildDisplayRows, rowIndexFor } from '../CodeView';
import { trimToWholeLines, utf8ByteLength } from '../useObjectContent';

// The content hook imports the S3 service (AWS SDK): not needed for these pure helpers.
jest.mock('../../../services/s3Service', () => ({ getSignedObjectUrl: jest.fn(), uploadFile: jest.fn() }));

describe('buildDisplayRows', () => {
  it('soft-wraps lines into equal-height rows', () => {
    const { rows, firstRow } = buildDisplayRows(['short', 'Lorem ipsum dolor sit amet'], 12);
    expect(rows.map((r) => [r.line, r.text, r.first])).toEqual([
      [0, 'short', true],
      [1, 'Lorem ipsum ', true],
      [1, 'dolor sit ', false],
      [1, 'amet', false],
    ]);
    expect(firstRow).toEqual([0, 1]);
    expect(rowIndexFor(rows, firstRow, 1, 0)).toBe(1);
    expect(rowIndexFor(rows, firstRow, 1, 20)).toBe(2);
    expect(rowIndexFor(rows, firstRow, 1, 22)).toBe(3);
  });
  it('chunks very long lines when not wrapping', () => {
    const { rows, maxLen } = buildDisplayRows(['x'.repeat(9000)], null, 4000);
    expect(rows.map((r) => r.offset)).toEqual([0, 4000, 8000]);
    expect(maxLen).toBe(4000);
  });
});

describe('content helpers', () => {
  it('counts UTF-8 bytes', () => {
    expect(utf8ByteLength('abc')).toBe(3);
    expect(utf8ByteLength('été')).toBe(5);
    expect(utf8ByteLength('—')).toBe(3);
    expect(utf8ByteLength('😀')).toBe(4);
  });
  it('keeps whole lines of a partial download', () => {
    expect(trimToWholeLines('a\nb\npart')).toBe('a\nb\n');
    expect(trimToWholeLines('no break')).toBe('no break');
  });
});
