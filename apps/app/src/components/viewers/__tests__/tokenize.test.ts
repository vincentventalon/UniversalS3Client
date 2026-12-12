import { tokenizeJsonLine, tokenizeYamlLine } from '../tokenize';

const kinds = (line: string, tokens: { start: number; end: number; kind: string }[]) =>
  tokens.map((t) => [line.slice(t.start, t.end), t.kind]);

describe('tokenizeJsonLine', () => {
  it('colours keys, strings, numbers, keywords and punctuation', () => {
    const line = '  "email": "u0@example.com", "n": -1.5e3, "ok": true, "x": null}';
    expect(kinds(line, tokenizeJsonLine(line))).toEqual([
      ['"email"', 'key'],
      [':', 'punctuation'],
      ['"u0@example.com"', 'string'],
      [',', 'punctuation'],
      ['"n"', 'key'],
      [':', 'punctuation'],
      ['-1.5e3', 'number'],
      [',', 'punctuation'],
      ['"ok"', 'key'],
      [':', 'punctuation'],
      ['true', 'keyword'],
      [',', 'punctuation'],
      ['"x"', 'key'],
      [':', 'punctuation'],
      ['null', 'keyword'],
      ['}', 'punctuation'],
    ]);
  });
  it('survives an unterminated string', () => {
    expect(kinds('"abc', tokenizeJsonLine('"abc'))).toEqual([['"abc', 'string']]);
  });
});

describe('tokenizeYamlLine', () => {
  it('colours a key and a plain value', () => {
    expect(kinds('  name: api', tokenizeYamlLine('  name: api'))).toEqual([
      ['name', 'key'],
      [':', 'punctuation'],
      ['api', 'string'],
    ]);
  });
  it('handles list items, numbers, quoted strings and comments', () => {
    const line = '    - OTHER: "two" # note';
    expect(kinds(line, tokenizeYamlLine(line))).toEqual([
      ['-', 'punctuation'],
      ['OTHER', 'key'],
      [':', 'punctuation'],
      ['"two"', 'string'],
      ['# note', 'comment'],
    ]);
    expect(kinds('replicas: 3', tokenizeYamlLine('replicas: 3'))).toContainEqual(['3', 'number']);
    expect(kinds('on: true', tokenizeYamlLine('on: true'))).toContainEqual(['true', 'keyword']);
  });
  it('colours flow collections and document markers', () => {
    const line = 'list: [a, 2, true]';
    expect(kinds(line, tokenizeYamlLine(line))).toEqual(
      expect.arrayContaining([
        ['a', 'string'],
        ['2', 'number'],
        ['true', 'keyword'],
      ])
    );
    expect(kinds('---', tokenizeYamlLine('---'))).toEqual([['---', 'punctuation']]);
  });
  it('does not treat # inside a value as a comment', () => {
    expect(kinds('url: a#b', tokenizeYamlLine('url: a#b'))).toContainEqual(['a#b', 'string']);
  });
});
