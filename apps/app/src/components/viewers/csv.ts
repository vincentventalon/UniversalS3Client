/**
 * RFC 4180 CSV parsing and writing. Pure: tested in __tests__/csv.test.ts.
 *
 * Handles quoted fields with delimiters, escaped quotes (""), newlines inside
 * quotes, CRLF / LF / CR line endings, a UTF-8 BOM, and sniffs the delimiter
 * (comma, semicolon, tab, pipe). Cells are never trimmed, so a parse → write
 * round trip keeps the data as it was.
 */

export type CsvDelimiter = ',' | ';' | '\t' | '|';

export interface CsvTable {
  headers: string[];
  rows: string[][];
  delimiter: CsvDelimiter;
  /** Line ending to write back ("\r\n" if the file used it). */
  lineEnding: '\n' | '\r\n';
  /** The file ended with a line break (kept on save). */
  trailingNewline: boolean;
  /** A quote was still open at the end of the input (truncated or malformed file). */
  unterminatedQuote: boolean;
  /** The parsed text (BOM removed) and each record's [start, end) in it: header first, then rows. */
  source?: string;
  spans?: [number, number][];
  bom?: boolean;
}

const CANDIDATES: CsvDelimiter[] = [',', ';', '\t', '|'];

type Counts = Record<CsvDelimiter, number>;
const zeroCounts = (): Counts => ({ ',': 0, ';': 0, '\t': 0, '|': 0 });

/**
 * Counts each candidate outside quotes on the first lines. The delimiter that
 * appears the same number of times on most lines wins; ties go to the most
 * frequent. Defaults to a comma.
 */
export function detectDelimiter(text: string): CsvDelimiter {
  const sample = text.slice(0, 16 * 1024);
  const lines: Counts[] = [];
  let current = zeroCounts();
  let inQuotes = false;
  for (let i = 0; i < sample.length; i++) {
    const ch = sample[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes && (ch === '\n' || ch === '\r')) {
      if (ch === '\r' && sample[i + 1] === '\n') i++;
      lines.push(current);
      current = zeroCounts();
      if (lines.length >= 10) break;
    } else if (!inQuotes && (ch === ',' || ch === ';' || ch === '\t' || ch === '|')) {
      current[ch]++;
    }
  }
  // The last line may be cut by the sample: use it only when it is the only one.
  if (lines.length === 0) lines.push(current);

  let best: CsvDelimiter = ',';
  let bestScore = 0;
  for (const d of CANDIDATES) {
    const first = lines[0][d];
    if (first === 0) continue;
    const consistency = lines.filter((l) => l[d] === first).length / lines.length;
    const score = consistency * 1000 + first;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

/** Parses CSV text into records (arrays of fields). */
export function parseCsvRecords(
  input: string,
  delimiter: CsvDelimiter = ','
): { records: string[][]; spans: [number, number][]; unterminatedQuote: boolean } {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const records: string[][] = [];
  const spans: [number, number][] = [];
  let recordStart = 0;
  let record: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldStarted = false;
  let i = 0;
  const n = text.length;

  const endField = () => {
    record.push(field);
    field = '';
    fieldStarted = false;
  };
  const endRecord = (end: number) => {
    endField();
    records.push(record);
    spans.push([recordStart, end]);
    record = [];
  };

  while (i < n) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    }
    if (ch === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      i++;
      continue;
    }
    if (ch === delimiter) {
      endField();
      i++;
      continue;
    }
    if (ch === '\r' || ch === '\n') {
      endRecord(i);
      i += ch === '\r' && text[i + 1] === '\n' ? 2 : 1;
      recordStart = i;
      continue;
    }
    // A stray quote in the middle of an unquoted field is kept literally.
    field += ch;
    fieldStarted = true;
    i++;
  }
  const unterminatedQuote = inQuotes;
  if (field.length > 0 || fieldStarted || record.length > 0) endRecord(n);
  return { records, spans, unterminatedQuote };
}

/** Parses a CSV file: first record = headers, rows padded to the header width. */
export function parseCsv(input: string, delimiter?: CsvDelimiter): CsvTable {
  const bom = input.charCodeAt(0) === 0xfeff;
  const text = bom ? input.slice(1) : input;
  const d = delimiter ?? detectDelimiter(text);
  const lineEnding: '\n' | '\r\n' = /\r\n/.test(text.slice(0, 64 * 1024)) ? '\r\n' : '\n';
  const trailingNewline = /\r?\n$|\r$/.test(text);
  const parsed = parseCsvRecords(text, d);
  const { unterminatedQuote } = parsed;
  // Drop blank lines (a record with one empty field), common at the end of files.
  const keep = parsed.records.map((r) => !(r.length === 1 && r[0] === ''));
  const nonBlank = parsed.records.filter((_, k) => keep[k]);
  const spans = parsed.spans.filter((_, k) => keep[k]);
  if (nonBlank.length === 0) {
    return {
      headers: [],
      rows: [],
      delimiter: d,
      lineEnding,
      trailingNewline,
      unterminatedQuote,
      source: text,
      spans,
      bom,
    };
  }
  const width = nonBlank.reduce((max, r) => Math.max(max, r.length), 0);
  const headers = nonBlank[0].slice();
  for (let c = headers.length; c < width; c++) headers.push(`Column ${c + 1}`);
  const rows = nonBlank.slice(1).map((r) => {
    if (r.length >= width) return r;
    const padded = r.slice();
    while (padded.length < width) padded.push('');
    return padded;
  });
  return { headers, rows, delimiter: d, lineEnding, trailingNewline, unterminatedQuote, source: text, spans, bom };
}

function escapeField(value: string, delimiter: string): string {
  if (value.includes('"') || value.includes(delimiter) || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Writes a table back to CSV text with its original delimiter and line ending. */
export function serializeCsv(
  table: Pick<CsvTable, 'headers' | 'rows' | 'delimiter' | 'lineEnding' | 'trailingNewline'>
): string {
  const { headers, rows, delimiter, lineEnding, trailingNewline } = table;
  const lines = [headers, ...rows].map((r) => r.map((v) => escapeField(v, delimiter)).join(delimiter));
  return lines.join(lineEnding) + (trailingNewline ? lineEnding : '');
}

/**
 * Writes cell edits back into the original text, rewriting only the records
 * that changed: quoting, spacing and line endings of every other line are kept
 * byte for byte. `edits` keys are "row:column" (row -1 = header).
 */
export function applyCsvEdits(table: CsvTable, edits: Map<string, string>): string {
  if (!table.source || !table.spans) {
    // No source to patch (built by hand): write the whole table.
    const headers = table.headers.slice();
    const rows = table.rows.map((r) => r.slice());
    edits.forEach((v, key) => {
      const [r, c] = key.split(':').map(Number);
      if (r < 0) headers[c] = v;
      else rows[r][c] = v;
    });
    return serializeCsv({ ...table, headers, rows });
  }
  const byRecord = new Map<number, Map<number, string>>();
  edits.forEach((value, key) => {
    const [r, c] = key.split(':').map(Number);
    const record = r + 1; // header is record 0
    if (!byRecord.has(record)) byRecord.set(record, new Map());
    byRecord.get(record)!.set(c, value);
  });
  let out = table.source;
  // Patch from the end so earlier offsets stay valid.
  const records = Array.from(byRecord.keys()).sort((a, b) => b - a);
  for (const record of records) {
    const span = table.spans[record];
    if (!span) continue;
    const fields = (record === 0 ? table.headers : table.rows[record - 1]).slice();
    byRecord.get(record)!.forEach((value, c) => {
      fields[c] = value;
    });
    const line = fields.map((v) => escapeField(v, table.delimiter)).join(table.delimiter);
    out = out.slice(0, span[0]) + line + out.slice(span[1]);
  }
  return (table.bom ? '\ufeff' : '') + out;
}

/** A column is numeric when at least 80% of its non-empty cells are numbers (sampled). */
export function isNumericColumn(rows: string[][], column: number, sample = 300): boolean {
  let numbers = 0;
  let filled = 0;
  const limit = Math.min(rows.length, sample);
  for (let r = 0; r < limit; r++) {
    const v = (rows[r][column] ?? '').trim();
    if (!v) continue;
    filled++;
    if (/^[-+]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?(e[-+]?\d+)?%?$/i.test(v) && /\d/.test(v)) numbers++;
  }
  return filled > 0 && numbers / filled >= 0.8;
}

/**
 * Column widths in points from the content (header and a sample of rows),
 * clamped so one long note can't make a column wider than a phone.
 */
export function measureColumnWidths(
  headers: string[],
  rows: string[][],
  {
    charWidth = 7.6,
    headerCharWidth = 7.4,
    padding = 24,
    min = 64,
    max = 280,
    sample = 300,
  }: {
    charWidth?: number;
    headerCharWidth?: number;
    padding?: number;
    min?: number;
    max?: number;
    sample?: number;
  } = {}
): number[] {
  const limit = Math.min(rows.length, sample);
  return headers.map((h, c) => {
    let longest = h.length * headerCharWidth;
    for (let r = 0; r < limit; r++) {
      const v = rows[r][c] ?? '';
      // Only the first line of a multi-line cell is shown in the table.
      const nl = v.indexOf('\n');
      const len = nl >= 0 ? nl : v.length;
      const w = len * charWidth;
      if (w > longest) longest = w;
    }
    return Math.round(Math.min(max, Math.max(min, longest + padding)));
  });
}

/** Row indices whose cells contain the query (case-insensitive). */
export function filterRows(rows: string[][], query: string): number[] {
  const q = query.trim().toLowerCase();
  const out: number[] = [];
  if (!q) {
    for (let i = 0; i < rows.length; i++) out.push(i);
    return out;
  }
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].some((cell) => cell.toLowerCase().includes(q))) out.push(i);
  }
  return out;
}
