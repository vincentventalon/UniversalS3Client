import {
  expandTabs,
  findMatches,
  groupMatchesByLine,
  marksFor,
  mergeSegments,
  splitLines,
  wrapLine,
} from '../textSearch';

describe('splitLines', () => {
  it('splits on any line ending and ignores the final break', () => {
    expect(splitLines('a\r\nb\nc\rd\n')).toEqual(['a', 'b', 'c', 'd']);
    expect(splitLines('')).toEqual([]);
    expect(splitLines('\n')).toEqual(['']);
  });
});

describe('findMatches', () => {
  it('is case-insensitive and non-overlapping, in reading order', () => {
    expect(findMatches(['Lorem lorem', 'xx LOREM'], 'lorem')).toEqual([
      { line: 0, start: 0, end: 5 },
      { line: 0, start: 6, end: 11 },
      { line: 1, start: 3, end: 8 },
    ]);
    expect(findMatches(['aaaa'], 'aa')).toHaveLength(2);
  });
  it('caps the number of matches and ignores an empty query', () => {
    expect(findMatches(['a'.repeat(100)], 'a', 10)).toHaveLength(10);
    expect(findMatches(['abc'], '')).toEqual([]);
  });
  it('groups matches by line with their global index', () => {
    const grouped = groupMatchesByLine(findMatches(['ab ab', 'ab'], 'ab'));
    expect(grouped.get(0)?.map((m) => m.index)).toEqual([0, 1]);
    expect(grouped.get(1)?.map((m) => m.index)).toEqual([2]);
  });
});

describe('mergeSegments', () => {
  it('splits a line where colour or highlight changes', () => {
    const segs = mergeSegments(
      '"key": 1',
      [
        { start: 0, end: 5, kind: 'key' },
        { start: 5, end: 6, kind: 'punctuation' },
        { start: 7, end: 8, kind: 'number' },
      ],
      [{ start: 1, end: 4, current: true }]
    );
    expect(segs).toEqual([
      { text: '"', kind: 'key' },
      { text: 'key', kind: 'key', mark: 'current' },
      { text: '"', kind: 'key' },
      { text: ':', kind: 'punctuation' },
      { text: ' ' },
      { text: '1', kind: 'number' },
    ]);
  });
  it('returns the plain line without tokens or marks', () => {
    expect(mergeSegments('abc', [], [])).toEqual([{ text: 'abc' }]);
    expect(mergeSegments('', [], [])).toEqual([]);
  });
});

describe('wrapLine', () => {
  it('breaks after the last space that fits', () => {
    const text = 'Lorem ipsum dolor sit amet';
    const starts = wrapLine(text, 12);
    expect(starts.map((s, i) => text.slice(s, starts[i + 1]))).toEqual(['Lorem ipsum ', 'dolor sit ', 'amet']);
  });
  it('cuts words longer than a row', () => {
    expect(wrapLine('abcdefghij', 4)).toEqual([0, 4, 8]);
  });
  it('keeps short lines whole', () => {
    expect(wrapLine('short', 40)).toEqual([0]);
    expect(wrapLine('', 40)).toEqual([0]);
  });
});

describe('helpers', () => {
  it('expands tabs for display', () => {
    expect(expandTabs('\tx')).toBe('    x');
  });
  it('marks every occurrence and flags the current one', () => {
    expect(marksFor('u27@x u27@', 'U27@', 0)).toEqual([
      { start: 0, end: 4, current: true },
      { start: 6, end: 10, current: false },
    ]);
  });
});
