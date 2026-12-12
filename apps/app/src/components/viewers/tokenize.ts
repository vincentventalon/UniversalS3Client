/**
 * Line-by-line syntax tokenizers for JSON and YAML text. Deliberately light:
 * they colour what a reader needs (keys, strings, numbers, keywords, comments)
 * and never throw on broken input. Pure: tested in __tests__/tokenize.test.ts.
 */
import type { Token } from './textSearch';

export type Language = 'json' | 'yaml' | 'plain';
export type LineTokenizer = (line: string) => Token[];

const JSON_TOKEN = /("(?:[^"\\]|\\.)*"?)(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}[\],:])/g;

export function tokenizeJsonLine(line: string, offset = 0): Token[] {
  const tokens: Token[] = [];
  JSON_TOKEN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = JSON_TOKEN.exec(line)) !== null) {
    const at = m.index + offset;
    if (m[1] !== undefined) {
      tokens.push({ start: at, end: at + m[1].length, kind: m[2] ? 'key' : 'string' });
      if (m[2]) {
        const colon = at + m[0].length - 1;
        tokens.push({ start: colon, end: colon + 1, kind: 'punctuation' });
      }
    } else if (m[3] !== undefined) {
      tokens.push({ start: at, end: at + m[3].length, kind: 'number' });
    } else if (m[4] !== undefined) {
      tokens.push({ start: at, end: at + m[4].length, kind: 'keyword' });
    } else if (m[5] !== undefined) {
      tokens.push({ start: at, end: at + 1, kind: 'punctuation' });
    }
    if (m[0].length === 0) JSON_TOKEN.lastIndex++;
  }
  return tokens;
}

const YAML_NUMBER = /^[-+]?(\d[\d_]*(\.\d*)?([eE][-+]?\d+)?|\.\d+|0x[0-9a-fA-F]+|0o[0-7]+|\.inf|\.nan)$/i;
const YAML_KEYWORD = /^(true|false|yes|no|on|off|null|~)$/i;
const YAML_KEY = /^("[^"]*"|'[^']*'|[^\s#:{}[\],'"&*!|>][^#]*?)(\s*:)(?=\s|$)/;

/** Index of a comment "#" (start of line or after whitespace, outside quotes), or -1. */
function commentStart(line: string): number {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    const prev = i === 0 ? ' ' : line[i - 1];
    if ((ch === '"' || ch === "'") && /[\s:[\]{},-]/.test(prev)) {
      quote = ch;
    } else if (ch === '#' && /\s/.test(prev)) {
      return i;
    }
  }
  return -1;
}

function classifyScalar(value: string, at: number, tokens: Token[]) {
  if (!value) return;
  const end = at + value.length;
  if (value[0] === '"' || value[0] === "'") {
    tokens.push({ start: at, end, kind: 'string' });
  } else if (/^[|>][-+]?\d*$/.test(value)) {
    tokens.push({ start: at, end, kind: 'punctuation' });
  } else if (value[0] === '[' || value[0] === '{') {
    // Flow collection: reuse the JSON tokenizer, then colour bare words as strings.
    const inner = tokenizeJsonLine(value, at);
    tokens.push(...inner);
    const re = /[^\s,[\]{}:"']+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(value)) !== null) {
      const s = at + m.index;
      if (inner.some((t) => t.start <= s && t.end > s)) continue;
      const word = m[0];
      tokens.push({
        start: s,
        end: s + word.length,
        kind: YAML_NUMBER.test(word) ? 'number' : YAML_KEYWORD.test(word) ? 'keyword' : 'string',
      });
    }
  } else if (value[0] === '&' || value[0] === '*' || value[0] === '!') {
    const space = value.search(/\s/);
    const head = space < 0 ? value : value.slice(0, space);
    tokens.push({ start: at, end: at + head.length, kind: 'keyword' });
    if (space >= 0) {
      const rest = value.slice(space).trimStart();
      classifyScalar(rest, end - rest.length, tokens);
    }
  } else if (YAML_NUMBER.test(value)) {
    tokens.push({ start: at, end, kind: 'number' });
  } else if (YAML_KEYWORD.test(value)) {
    tokens.push({ start: at, end, kind: 'keyword' });
  } else {
    tokens.push({ start: at, end, kind: 'string' });
  }
}

export function tokenizeYamlLine(line: string): Token[] {
  const tokens: Token[] = [];
  const hash = commentStart(line);
  const body = (hash >= 0 ? line.slice(0, hash) : line).replace(/\s+$/, '');
  if (hash >= 0) tokens.push({ start: hash, end: line.length, kind: 'comment' });
  if (/^(---|\.\.\.)(\s|$)/.test(body)) {
    tokens.push({ start: 0, end: 3, kind: 'punctuation' });
    return tokens;
  }
  if (/^%/.test(body)) {
    tokens.push({ start: 0, end: body.length, kind: 'keyword' });
    return tokens;
  }
  let pos = 0;
  const indent = /^\s*/.exec(body)![0].length;
  pos = indent;
  const dashes = /^(-(\s+|$))+/.exec(body.slice(pos));
  if (dashes) {
    tokens.push({ start: pos, end: pos + dashes[0].trimEnd().length, kind: 'punctuation' });
    pos += dashes[0].length;
  }
  const key = YAML_KEY.exec(body.slice(pos));
  if (key) {
    tokens.push({ start: pos, end: pos + key[1].length, kind: 'key' });
    const colon = pos + key[0].length - 1;
    tokens.push({ start: colon, end: colon + 1, kind: 'punctuation' });
    pos += key[0].length;
  }
  const rest = body.slice(pos);
  const lead = rest.length - rest.trimStart().length;
  classifyScalar(rest.trim(), pos + lead, tokens);
  return tokens.sort((a, b) => a.start - b.start);
}

const jsonLineTokenizer: LineTokenizer = (line) => tokenizeJsonLine(line);

/** Stable tokenizer per language (identity matters: rows memoise on it). */
export function tokenizerFor(language: Language): LineTokenizer | undefined {
  if (language === 'json') return jsonLineTokenizer;
  if (language === 'yaml') return tokenizeYamlLine;
  return undefined;
}
