import { useCallback, useEffect, useRef, useState } from 'react';
import { getSignedObjectUrl, uploadFile } from '../../services/s3Service';
import type { S3Object, S3Provider } from '../../types';
import { guessContentType } from './format';
import { describeLoadError, HttpError, LoadErrorInfo } from './loadErrors';

export type LoadMode = 'full' | 'partial';

export type ContentState =
  | { status: 'loading'; mode: LoadMode }
  | { status: 'tooLarge' }
  | { status: 'error'; error: LoadErrorInfo; mode: LoadMode }
  | {
      status: 'ready';
      text: string;
      /** Only the first `previewBytes` were loaded: never save this text. */
      partial: boolean;
      /** Content-Type returned by the server (kept when saving). */
      contentType: string | null;
      /** Byte size of the object as last known (listing, or after a save). */
      size: number;
    };

export interface ContentOptions {
  /** Above this size, ask before downloading the whole file. */
  guardBytes: number;
  /** Size of the "Show the beginning" preview. */
  previewBytes: number;
}

export interface ObjectContent {
  state: ContentState;
  load: (mode: LoadMode) => void;
  retry: () => void;
  /** Uploads `text` over the object. Resolves when saved; rejects with the upload error. */
  save: (text: string) => Promise<void>;
}

export const DEFAULT_GUARD_BYTES = 2 * 1024 * 1024;
export const DEFAULT_PREVIEW_BYTES = 512 * 1024;

/** UTF-8 byte length of a JS string, without TextEncoder (not on every Hermes build). */
export function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

/** A partial download may end mid-line (or mid-character): keep whole lines only. */
export function trimToWholeLines(text: string): string {
  const cut = Math.max(text.lastIndexOf('\n'), text.lastIndexOf('\r'));
  return cut > 0 ? text.slice(0, cut + 1) : text;
}

/**
 * Downloads an object as text through a short-lived presigned URL, with a size
 * guard, an optional partial (Range) load, and save-back via uploadFile.
 */
export function useObjectContent(
  provider: S3Provider,
  bucketName: string,
  object: S3Object,
  { guardBytes = DEFAULT_GUARD_BYTES, previewBytes = DEFAULT_PREVIEW_BYTES }: Partial<ContentOptions> = {}
): ObjectContent {
  const [state, setState] = useState<ContentState>(() =>
    object.size > guardBytes ? { status: 'tooLarge' } : { status: 'loading', mode: 'full' }
  );
  const request = useRef(0);
  const lastMode = useRef<LoadMode>('full');
  const contentTypeRef = useRef<string | null>(null);

  const load = useCallback(
    async (mode: LoadMode) => {
      const id = ++request.current;
      lastMode.current = mode;
      setState({ status: 'loading', mode });
      try {
        const url = await getSignedObjectUrl(provider, bucketName, object.key, 300);
        const response = await fetch(
          url,
          mode === 'partial' ? { headers: { Range: `bytes=0-${previewBytes - 1}` } } : undefined
        );
        if (!response.ok) {
          const body = await response.text().catch(() => '');
          throw new HttpError(response.status, body);
        }
        const raw = await response.text();
        if (id !== request.current) return;
        // 206 = the server honoured the Range; 200 = it sent everything anyway.
        const totalMatch = /\/(\d+)\s*$/.exec(response.headers.get('content-range') ?? '');
        const total = totalMatch ? Number(totalMatch[1]) : object.size;
        const partial = mode === 'partial' && response.status === 206 && total > previewBytes;
        const contentType = response.headers.get('content-type');
        contentTypeRef.current = contentType;
        setState({
          status: 'ready',
          text: partial ? trimToWholeLines(raw) : raw,
          partial,
          contentType,
          size: partial ? total : utf8ByteLength(raw),
        });
      } catch (error) {
        if (id !== request.current) return;
        setState({ status: 'error', error: describeLoadError(error), mode });
      }
    },
    [provider, bucketName, object.key, object.size, previewBytes]
  );

  useEffect(() => {
    if (object.size <= guardBytes) load('full');
    else setState({ status: 'tooLarge' });
    // Invalidate any response still in flight (the ref object itself is stable).
    const pending = request;
    return () => {
      pending.current++;
    };
  }, [load, object.size, guardBytes]);

  const retry = useCallback(() => load(lastMode.current), [load]);

  const save = useCallback(
    async (text: string) => {
      const type =
        contentTypeRef.current && !/octet-stream/i.test(contentTypeRef.current)
          ? contentTypeRef.current
          : guessContentType(object.name);
      const blob = new Blob([text], { type });
      const uri = URL.createObjectURL(blob);
      try {
        await uploadFile(provider, bucketName, object.key, uri);
      } finally {
        try {
          URL.revokeObjectURL(uri);
        } catch {
          // Not implemented on every platform.
        }
      }
      setState({ status: 'ready', text, partial: false, contentType: type, size: utf8ByteLength(text) });
    },
    [provider, bucketName, object.key, object.name]
  );

  return { state, load, retry, save };
}
