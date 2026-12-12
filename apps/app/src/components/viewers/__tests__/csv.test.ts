import {
  applyCsvEdits,
  detectDelimiter,
  filterRows,
  isNumericColumn,
  measureColumnWidths,
  parseCsv,
  parseCsvRecords,
  serializeCsv,
} from '../csv';

describe('parseCsv', () => {
  it('keeps commas inside quoted fields', () => {
    const t = parseCsv('id,name\n0,"Name, 0"\n1,"Name, 1"\n');
    expect(t.headers).toEqual(['id', 'name']);
    expect(t.rows).toEqual([
      ['0', 'Name, 0'],
      ['1', 'Name, 1'],
    ]);
    expect(t.trailingNewline).toBe(true);
  });

  it('unescapes doubled quotes and keeps line breaks inside quotes', () => {
    const t = parseCsv('a,b\n"say ""hi""","line 1\nline 2"');
    expect(t.rows).toEqual([['say "hi"', 'line 1\nline 2']]);
  });

  it('handles CRLF, a BOM, and does not trim cells', () => {
    const t = parseCsv('\ufeffa, b\r\n 1 ,2\r\n');
    expect(t.headers).toEqual(['a', ' b']);
    expect(t.rows).toEqual([[' 1 ', '2']]);
    expect(t.lineEnding).toBe('\r\n');
  });

  it('pads ragged rows and names extra columns', () => {
    const t = parseCsv('a,b\n1\n1,2,3');
    expect(t.headers).toEqual(['a', 'b', 'Column 3']);
    expect(t.rows).toEqual([
      ['1', '', ''],
      ['1', '2', '3'],
    ]);
  });

  it('returns an empty table for an empty or blank file', () => {
    expect(parseCsv('').headers).toEqual([]);
    expect(parseCsv('\n\n').headers).toEqual([]);
    expect(parseCsv('a,b\n').rows).toEqual([]);
  });

  it('flags an unterminated quote', () => {
    expect(parseCsv('a\n"open').unterminatedQuote).toBe(true);
    expect(parseCsv('a\n"closed"').unterminatedQuote).toBe(false);
  });

  it('parses the seeded 200-row file with quoted commas', () => {
    const text =
      'id,name,email,country,amount,notes\n' +
      Array.from(
        { length: 200 },
        (_, i) =>
          `${i},"Name, ${i}",user${i}@example.com,MT,${(i * 13.37).toFixed(2)},"long note ${'x'.repeat(i % 40)}"`
      ).join('\n');
    const t = parseCsv(text);
    expect(t.rows).toHaveLength(200);
    expect(t.rows[199]).toEqual([
      '199',
      'Name, 199',
      'user199@example.com',
      'MT',
      '2660.63',
      `long note ${'x'.repeat(39)}`,
    ]);
  });
});

describe('detectDelimiter', () => {
  it('finds commas, semicolons, tabs and pipes', () => {
    expect(detectDelimiter('a,b,c\n1,2,3')).toBe(',');
    expect(detectDelimiter('a;b;c\n1,5;2,5;3')).toBe(';');
    expect(detectDelimiter('a\tb\n1\t2')).toBe('\t');
    expect(detectDelimiter('a|b\n1|2')).toBe('|');
  });
  it('ignores delimiters inside quotes and defaults to a comma', () => {
    expect(detectDelimiter('"a;b;c",d\n"x;y",z')).toBe(',');
    expect(detectDelimiter('single column')).toBe(',');
  });
  it('is used by parseCsv', () => {
    expect(parseCsv('a;b\n"1;5";2').rows).toEqual([['1;5', '2']]);
  });
});

describe('serializeCsv', () => {
  it('quotes only what needs it and round-trips', () => {
    const t = parseCsv('a,b\n"x, y","say ""hi"""\nplain,"multi\nline"\n');
    const out = serializeCsv(t);
    expect(out).toBe('a,b\n"x, y","say ""hi"""\nplain,"multi\nline"\n');
    expect(parseCsv(out).rows).toEqual(t.rows);
  });
});

describe('applyCsvEdits', () => {
  const source = 'id,"name"\r\n0,"Name, 0"\r\n1,"quoted"\r\n';
  it('rewrites only the edited records and keeps the rest byte for byte', () => {
    const t = parseCsv(source);
    const out = applyCsvEdits(t, new Map([['1:1', 'Ada "the" Lovelace, PhD']]));
    expect(out).toBe('id,"name"\r\n0,"Name, 0"\r\n1,"Ada ""the"" Lovelace, PhD"\r\n');
  });
  it('edits the header and keeps a BOM', () => {
    const t = parseCsv('\ufeffa,b\n1,2');
    expect(applyCsvEdits(t, new Map([['-1:0', 'A']]))).toBe('\ufeffA,b\n1,2');
  });
  it('returns the source unchanged without edits', () => {
    expect(applyCsvEdits(parseCsv(source), new Map())).toBe(source);
  });
});

describe('parseCsvRecords spans', () => {
  it('reports where each record sits in the text', () => {
    const { spans } = parseCsvRecords('a,b\r\n"x\ny",2\n', ',');
    expect(spans).toEqual([
      [0, 3],
      [5, 12],
    ]);
  });
});

describe('table helpers', () => {
  it('detects numeric columns', () => {
    const rows = [
      ['1', 'a'],
      ['2.5', 'b'],
      ['-3', 'c'],
      ['1,200', 'd'],
      ['', 'e'],
    ];
    expect(isNumericColumn(rows, 0)).toBe(true);
    expect(isNumericColumn(rows, 1)).toBe(false);
  });
  it('clamps column widths', () => {
    const widths = measureColumnWidths(['id', 'notes'], [['1', 'x'.repeat(500)]], {
      charWidth: 8,
      padding: 24,
      min: 64,
      max: 280,
    });
    expect(widths).toEqual([64, 280]);
  });
  it('filters rows case-insensitively', () => {
    const rows = [['Name, 19'], ['other'], ['name, 190']];
    expect(filterRows(rows, 'NAME, 19')).toEqual([0, 2]);
    expect(filterRows(rows, '  ')).toEqual([0, 1, 2]);
  });
});
