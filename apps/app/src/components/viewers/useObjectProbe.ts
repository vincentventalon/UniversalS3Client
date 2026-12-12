import { useCallback, useEffect, useRef, useState } from 'react';
import { getSignedObjectUrl } from '../../services/s3Service';
import type { S3Object, S3Provider } from '../../types';
import { describeLoadError, HttpError, LoadErrorInfo } from './loadErrors';
import { trimToWholeLines } from './useObjectContent';

export type ProbeState =
  | { status: 'loading' }
  | { status: 'ready'; contentType: string | null; excerpt: string | null; truncated: boolean }
  | { status: 'error'; error: LoadErrorInfo };

/**
 * One small ranged GET for the details screen: the Content-Type (not in the
 * listing) and, for text files, the first few KB for an excerpt.
 */
export function useObjectProbe(
  provider: S3Provider,
  bucketName: string,
  object: S3Object,
  { excerpt, excerptBytes = 8 * 1024 }: { excerpt: boolean; excerptBytes?: number }
) {
  const [state, setState] = useState<ProbeState>({ status: 'loading' });
  const [nonce, setNonce] = useState(0);
  const request = useRef(0);

  useEffect(() => {
    const id = ++request.current;
    setState({ status: 'loading' });
    (async () => {
      try {
        const url = await getSignedObjectUrl(provider, bucketName, object.key, 300);
        const wanted = excerpt ? excerptBytes : 1;
        // An empty object can't satisfy a range (416): ask for it whole.
        const init = object.size > 0 ? { headers: { Range: `bytes=0-${wanted - 1}` } } : undefined;
        const response = await fetch(url, init);
        if (!response.ok && response.status !== 416) {
          throw new HttpError(response.status, await response.text().catch(() => ''));
        }
        const contentType = response.headers.get('content-type');
        let text: string | null = null;
        let truncated = false;
        if (excerpt && response.status !== 416) {
          const raw = await response.text();
          truncated = response.status === 206 && object.size > wanted;
          text = truncated ? trimToWholeLines(raw) : raw;
        }
        if (id === request.current) setState({ status: 'ready', contentType, excerpt: text, truncated });
      } catch (error) {
        if (id === request.current) setState({ status: 'error', error: describeLoadError(error) });
      }
    })();
    // Invalidate any response still in flight (the ref object itself is stable).
    const pending = request;
    return () => {
      pending.current++;
    };
  }, [provider, bucketName, object.key, object.size, excerpt, excerptBytes, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { state, reload };
}

/** A presigned URL for <Image>, regenerated when the key changes. */
export function useSignedUrl(provider: S3Provider, bucketName: string, key: string, expires = 3600) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    let alive = true;
    setUrl(null);
    setError(null);
    getSignedObjectUrl(provider, bucketName, key, expires).then(
      (u) => alive && setUrl(u),
      (e) => alive && setError(e)
    );
    return () => {
      alive = false;
    };
  }, [provider, bucketName, key, expires, nonce]);
  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { url, error, reload };
}
