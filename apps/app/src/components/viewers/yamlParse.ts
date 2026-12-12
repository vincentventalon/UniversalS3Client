import * as yaml from 'js-yaml';
import type { ParseErrorInfo } from './jsonLocate';
import { offsetToLocation } from './jsonLocate';

export type YamlParseResult = { ok: true; value: unknown; documents: number } | { ok: false; error: ParseErrorInfo };

function sentence(text: string): string {
  const t = text.trim();
  if (!t) return 'Invalid YAML.';
  const s = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(s) ? s : `${s}.`;
}

/**
 * Parses YAML (all documents of a multi-document stream). One document gives
 * its value; several give an array of documents. Errors carry line / column.
 */
export function parseYaml(text: string): YamlParseResult {
  try {
    const docs = yaml.loadAll(text) as unknown[];
    if (docs.length <= 1) return { ok: true, value: docs[0], documents: docs.length };
    return { ok: true, value: docs, documents: docs.length };
  } catch (e) {
    const err = e as { reason?: string; message?: string; mark?: { line: number; column: number; position: number } };
    if (err.mark && typeof err.mark.line === 'number') {
      const location = typeof err.mark.position === 'number' ? offsetToLocation(text, err.mark.position) : null;
      return {
        ok: false,
        error: {
          offset: location?.offset ?? 0,
          line: err.mark.line + 1,
          column: err.mark.column + 1,
          message: sentence(err.reason ?? err.message ?? ''),
        },
      };
    }
    return { ok: false, error: { offset: 0, line: 1, column: 1, message: sentence(err.message ?? '') } };
  }
}

/** YAML text of a value, for "Copy Value". */
export function dumpYaml(value: unknown): string {
  try {
    return yaml.dump(value, { lineWidth: -1 }).replace(/\n$/, '');
  } catch {
    return String(value);
  }
}
