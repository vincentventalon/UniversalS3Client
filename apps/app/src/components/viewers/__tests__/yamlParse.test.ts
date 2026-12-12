import { dumpYaml, parseYaml } from '../yamlParse';

describe('parseYaml', () => {
  it('parses one document', () => {
    expect(parseYaml('a: 1\nlist: [a, b]\n')).toEqual({ ok: true, value: { a: 1, list: ['a', 'b'] }, documents: 1 });
  });
  it('parses a multi-document stream into an array', () => {
    const r = parseYaml('a: 1\n---\nb: 2\n');
    expect(r).toEqual({ ok: true, value: [{ a: 1 }, { b: 2 }], documents: 2 });
  });
  it('treats an empty file as no document', () => {
    expect(parseYaml('')).toEqual({ ok: true, value: undefined, documents: 0 });
  });
  it('locates errors (the seeded broken.yml)', () => {
    const r = parseYaml('a: [1, 2\n  b: : :\n');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.line).toBe(2);
      expect(r.error.column).toBe(4);
      expect(r.error.message).toMatch(/^[A-Z].*\.$/);
    }
  });
  it('dumps values for copying', () => {
    expect(dumpYaml({ a: [1, 2] })).toBe('a:\n  - 1\n  - 2');
  });
});
