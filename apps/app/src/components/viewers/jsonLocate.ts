/**
 * Finds where a JSON document stops being valid, with a line and column,
 * independently of the JS engine (Hermes' JSON.parse errors carry no position).
 * Only used after JSON.parse has failed. Pure: tested in __tests__/jsonLocate.test.ts.
 */

export interface SourceLocation {
  /** 0-based character offset. */
  offset: number;
  /** 1-based line. */
  line: number;
  /** 1-based column. */
  column: number;
}

export interface ParseErrorInfo extends SourceLocation {
  message: string;
}

export function offsetToLocation(text: string, offset: number): SourceLocation {
  const clamped = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < clamped; i++) {
    const ch = text.charCodeAt(i);
    if (ch === 10) {
      line++;
      lineStart = i + 1;
    } else if (ch === 13) {
      if (text.charCodeAt(i + 1) !== 10) {
        line++;
        lineStart = i + 1;
      }
    }
  }
  return { offset: clamped, line, column: clamped - lineStart + 1 };
}

class JsonSyntaxError extends Error {
  offset: number;
  constructor(message: string, offset: number) {
    super(message);
    this.offset = offset;
  }
}

function describeChar(ch: string | undefined): string {
  if (ch === undefined) return 'the end of the file';
  if (ch === '\n' || ch === '\r') return 'a line break';
  if (ch === '\t') return 'a tab';
  return `“${ch}”`;
}

/**
 * Returns null when the text is valid JSON, otherwise the first error with its
 * location and a plain-English message ("Expected “,” or “]” but found “}”").
 */
export function locateJsonError(text: string): ParseErrorInfo | null {
  let i = 0;
  const n = text.length;
  // Skip a BOM like JSON.parse does not, but files saved by editors often have one.
  if (text.charCodeAt(0) === 0xfeff) i = 1;

  const fail = (message: string, at = i): never => {
    throw new JsonSyntaxError(message, at);
  };
  const ws = () => {
    while (i < n) {
      const c = text[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r') i++;
      else break;
    }
  };
  const literal = (word: string) => {
    for (let k = 0; k < word.length; k++) {
      if (text[i + k] !== word[k]) fail(`Unexpected ${describeChar(text[i + k])}. Did you mean “${word}”?`, i + k);
    }
    i += word.length;
  };
  const string = () => {
    const start = i;
    i++; // opening quote
    while (i < n) {
      const c = text[i];
      if (c === '"') {
        i++;
        return;
      }
      if (c === '\\') {
        const e = text[i + 1];
        if (e === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6)))
            fail('Invalid \\u escape: it needs four hex digits.', i);
          i += 6;
          continue;
        }
        if (e !== undefined && '"\\/bfnrt'.includes(e)) {
          i += 2;
          continue;
        }
        fail(`Invalid escape “\\${e ?? ''}” in a string.`, i);
      }
      if (c === '\n' || c === '\r') fail('Unterminated string: a line break can’t appear inside a string.', i);
      if (c.charCodeAt(0) < 0x20) fail('A control character can’t appear inside a string.', i);
      i++;
    }
    fail('Unterminated string: the closing quote is missing.', start);
  };
  const number = () => {
    const start = i;
    if (text[i] === '-') i++;
    if (text[i] === '0') {
      i++;
      if (text[i] !== undefined && /[0-9]/.test(text[i])) fail('Numbers can’t have leading zeros.', start);
    } else if (text[i] !== undefined && /[1-9]/.test(text[i])) {
      while (i < n && /[0-9]/.test(text[i])) i++;
    } else {
      fail(`Unexpected ${describeChar(text[i])} in a number.`);
    }
    if (text[i] === '.') {
      i++;
      if (!(text[i] !== undefined && /[0-9]/.test(text[i]))) fail('A digit must follow the decimal point.');
      while (i < n && /[0-9]/.test(text[i])) i++;
    }
    if (text[i] === 'e' || text[i] === 'E') {
      i++;
      if (text[i] === '+' || text[i] === '-') i++;
      if (!(text[i] !== undefined && /[0-9]/.test(text[i]))) fail('An exponent needs digits.');
      while (i < n && /[0-9]/.test(text[i])) i++;
    }
  };
  const value = (): void => {
    ws();
    const c = text[i];
    if (c === '{') return object();
    if (c === '[') return array();
    if (c === '"') return string();
    if (c === 't') return literal('true');
    if (c === 'f') return literal('false');
    if (c === 'n') return literal('null');
    if (c === '-' || (c !== undefined && /[0-9]/.test(c))) return number();
    if (c === "'") fail('Strings must use double quotes (").');
    if (c === undefined) fail('Unexpected end of the file: a value is missing.');
    fail(`Unexpected ${describeChar(c)}: a value was expected.`);
  };
  const object = () => {
    i++; // {
    ws();
    if (text[i] === '}') {
      i++;
      return;
    }
    for (;;) {
      ws();
      if (text[i] === '}') fail('Trailing comma: remove the “,” before “}”.', lastComma);
      if (text[i] !== '"') {
        if (text[i] === "'") fail('Keys must use double quotes (").');
        if (text[i] === undefined) fail('Unexpected end of the file: “}” is missing.');
        fail(`Expected a key in double quotes but found ${describeChar(text[i])}.`);
      }
      string();
      ws();
      if (text[i] !== ':') fail(`Expected “:” after the key but found ${describeChar(text[i])}.`);
      i++;
      value();
      ws();
      if (text[i] === ',') {
        lastComma = i;
        i++;
        continue;
      }
      if (text[i] === '}') {
        i++;
        return;
      }
      if (text[i] === undefined) fail('Unexpected end of the file: “}” is missing.');
      fail(`Expected “,” or “}” but found ${describeChar(text[i])}.`);
    }
  };
  const array = () => {
    i++; // [
    ws();
    if (text[i] === ']') {
      i++;
      return;
    }
    for (;;) {
      ws();
      if (text[i] === ']') fail('Trailing comma: remove the “,” before “]”.', lastComma);
      value();
      ws();
      if (text[i] === ',') {
        lastComma = i;
        i++;
        continue;
      }
      if (text[i] === ']') {
        i++;
        return;
      }
      if (text[i] === undefined) fail('Unexpected end of the file: “]” is missing.');
      fail(`Expected “,” or “]” but found ${describeChar(text[i])}.`);
    }
  };
  let lastComma = 0;

  try {
    ws();
    if (i >= n) fail('The file is empty: there is no JSON value.');
    value();
    ws();
    if (i < n) fail(`Unexpected ${describeChar(text[i])} after the end of the JSON value.`);
    return null;
  } catch (e) {
    if (e instanceof JsonSyntaxError) {
      return { ...offsetToLocation(text, e.offset), message: e.message };
    }
    // Deep nesting can overflow the stack: report it at the start.
    return { ...offsetToLocation(text, 0), message: 'The JSON is nested too deeply to check.' };
  }
}

/** Parses JSON; on failure returns a located error (from our scanner, or the engine's message as a fallback). */
export function parseJson(text: string): { ok: true; value: unknown } | { ok: false; error: ParseErrorInfo } {
  try {
    return { ok: true, value: JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text) };
  } catch (e) {
    const located = locateJsonError(text);
    if (located) return { ok: false, error: located };
    const message = e instanceof Error ? e.message : 'Invalid JSON.';
    return { ok: false, error: { ...offsetToLocation(text, 0), message } };
  }
}
