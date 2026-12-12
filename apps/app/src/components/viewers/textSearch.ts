/**
 * Line splitting, find-in-text, and merging syntax tokens with search
 * highlights into renderable segments. Pure: tested in __tests__/textSearch.test.ts.
 */

export type SyntaxKind = 'key' | 'string' | 'number' | 'keyword' | 'comment' | 'punctuation';

export interface Token {
  start: number;
  end: number;
  kind: SyntaxKind;
}

export interface TextMatch {
  /** 0-based line index. */
  line: number;
  start: number;
  end: number;
}

export interface Mark {
  start: number;
  end: number;
  current: boolean;
}

export interface Segment {
  text: string;
  kind?: SyntaxKind;
  mark?: 'match' | 'current';
}

/** Splits on \r\n, \n or \r. A final line break does not add an empty last line. */
export function splitLines(text: string): string[] {
  if (text.length === 0) return [];
  const lines = text.split(/\r\n|\n|\r/);
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/** Case-insensitive, non-overlapping matches, in reading order, capped at `limit`. */
export function findMatches(lines: string[], query: string, limit = 5000): TextMatch[] {
  const q = query.toLowerCase();
  const out: TextMatch[] = [];
  if (!q) return out;
  for (let line = 0; line < lines.length; line++) {
    const hay = lines[line].toLowerCase();
    let from = 0;
    for (;;) {
      const at = hay.indexOf(q, from);
      if (at < 0) break;
      out.push({ line, start: at, end: at + q.length });
      if (out.length >= limit) return out;
      from = at + q.length;
    }
  }
  return out;
}

/** Groups matches by line, remembering each match's global index (to flag the current one). */
export function groupMatchesByLine(matches: TextMatch[]): Map<number, { start: number; end: number; index: number }[]> {
  const map = new Map<number, { start: number; end: number; index: number }[]>();
  matches.forEach((m, index) => {
    const list = map.get(m.line);
    const entry = { start: m.start, end: m.end, index };
    if (list) list.push(entry);
    else map.set(m.line, [entry]);
  });
  return map;
}

/**
 * Cuts a line into segments where both the syntax kind and the highlight are
 * constant. Tokens and marks may overlap freely.
 */
export function mergeSegments(line: string, tokens: Token[], marks: Mark[]): Segment[] {
  if (tokens.length === 0 && marks.length === 0) return line ? [{ text: line }] : [];
  const cuts = new Set<number>([0, line.length]);
  for (const t of tokens) {
    cuts.add(Math.max(0, Math.min(line.length, t.start)));
    cuts.add(Math.max(0, Math.min(line.length, t.end)));
  }
  for (const m of marks) {
    cuts.add(Math.max(0, Math.min(line.length, m.start)));
    cuts.add(Math.max(0, Math.min(line.length, m.end)));
  }
  const points = Array.from(cuts).sort((a, b) => a - b);
  const segments: Segment[] = [];
  for (let p = 0; p < points.length - 1; p++) {
    const start = points[p];
    const end = points[p + 1];
    if (end <= start) continue;
    const token = tokens.find((t) => t.start <= start && t.end >= end);
    const mark = marks.find((m) => m.start <= start && m.end >= end);
    const seg: Segment = { text: line.slice(start, end) };
    if (token) seg.kind = token.kind;
    if (mark) seg.mark = mark.current ? 'current' : 'match';
    const prev = segments[segments.length - 1];
    if (prev && prev.kind === seg.kind && prev.mark === seg.mark) prev.text += seg.text;
    else segments.push(seg);
  }
  return segments;
}

/** Highlight ranges of a query inside one string (tree rows, table cells). */
export function marksFor(text: string, query: string, currentAt = -1): Mark[] {
  const q = query.toLowerCase();
  if (!q) return [];
  const hay = text.toLowerCase();
  const marks: Mark[] = [];
  let from = 0;
  for (;;) {
    const at = hay.indexOf(q, from);
    if (at < 0) break;
    marks.push({ start: at, end: at + q.length, current: at === currentAt });
    from = at + q.length;
  }
  return marks;
}

/** Tabs are drawn as 4 spaces so monospaced columns stay exact (display only). */
export function expandTabs(line: string): string {
  return line.includes('\t') ? line.replace(/\t/g, '    ') : line;
}

/**
 * Soft-wraps one line of monospaced text to `cols` columns: breaks after the
 * last space that fits, or mid-word when a word is longer than a row.
 * Returns the start offset of each visual row (always starts with 0).
 */
export function wrapLine(text: string, cols: number): number[] {
  const width = Math.max(1, Math.floor(cols));
  const starts = [0];
  let start = 0;
  while (text.length - start > width) {
    const limit = start + width; // first index that doesn't fit
    const space = text.lastIndexOf(' ', limit - 1);
    const end = space > start ? space + 1 : limit;
    starts.push(end);
    start = end;
  }
  return starts;
}
