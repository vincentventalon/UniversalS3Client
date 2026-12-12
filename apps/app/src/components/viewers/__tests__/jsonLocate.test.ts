import { locateJsonError, offsetToLocation, parseJson } from '../jsonLocate';

describe('locateJsonError', () => {
  it('returns null for valid JSON', () => {
    expect(locateJsonError('{"a": [1, 2.5e3, -0.1, true, null, "x\\n\\u00e9"]}')).toBeNull();
    expect(locateJsonError('  42 ')).toBeNull();
  });

  it('locates the end of a truncated file (the seeded broken.json)', () => {
    const e = locateJsonError('{"oops": [1, 2,');
    expect(e).toMatchObject({ line: 1, column: 16 });
    expect(e?.message).toMatch(/end of the file/);
  });

  it('points at a trailing comma', () => {
    const e = locateJsonError('{\n  "a": 1,\n}');
    expect(e).toMatchObject({ line: 2, column: 9 });
    expect(e?.message).toMatch(/Trailing comma/);
  });

  it('reports line and column on later lines', () => {
    const e = locateJsonError('{\n  "a": 1\n  "b": 2\n}');
    expect(e).toMatchObject({ line: 3, column: 3 });
    expect(e?.message).toBe('Expected “,” or “}” but found “"”.');
  });

  it('explains common mistakes', () => {
    expect(locateJsonError("{'a': 1}")?.message).toMatch(/double quotes/);
    expect(locateJsonError('{"a" 1}')?.message).toMatch(/Expected “:”/);
    expect(locateJsonError('[01]')?.message).toMatch(/leading zeros/);
    expect(locateJsonError('"abc')?.message).toMatch(/Unterminated string/);
    expect(locateJsonError('{} x')?.message).toMatch(/after the end/);
    expect(locateJsonError('   ')?.message).toMatch(/empty/);
    expect(locateJsonError('[tru]')?.message).toMatch(/Did you mean “true”/);
  });

  it('handles CRLF when counting lines', () => {
    expect(offsetToLocation('a\r\nb\rc', 5)).toEqual({ offset: 5, line: 3, column: 1 });
  });
});

describe('parseJson', () => {
  it('parses valid JSON, including with a BOM', () => {
    expect(parseJson('\ufeff{"a":1}')).toEqual({ ok: true, value: { a: 1 } });
  });
  it('returns a located error', () => {
    const r = parseJson('[1,]');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatchObject({ line: 1, column: 3 });
  });
});
