import type { IconName } from '../../ui';

export type S3ErrorKind = 'auth' | 'bucket' | 'notFound' | 'network' | 'other';

export interface DescribedError {
  kind: S3ErrorKind;
  /** Screen title when a listing fails. */
  title: string;
  /** Plain-language cause and what to do next. */
  message: string;
  /** Short lower-case reason for inline use: “photo.jpg”: access denied. */
  reason: string;
  icon: IconName;
  /** Raw code / message for "Show Details". */
  technical: string;
}

interface ErrorLike {
  name?: string;
  Code?: string;
  code?: string;
  message?: string;
  $metadata?: { httpStatusCode?: number };
}

const AUTH_CODES = [
  'AccessDenied',
  'InvalidAccessKeyId',
  'SignatureDoesNotMatch',
  'InvalidToken',
  'ExpiredToken',
  'Forbidden',
  'AllAccessDisabled',
  'AccountProblem',
];
const NETWORK_PATTERNS = [
  'network request failed',
  'failed to fetch',
  'load failed',
  'networkerror',
  'network error',
  'timeout',
  'timed out',
  'econnrefused',
  'enotfound',
  'offline',
  'internet connection',
];

/** Turns an AWS SDK / fetch error into words people can act on. */
export function describeS3Error(error: unknown, bucketName?: string): DescribedError {
  const e: ErrorLike = typeof error === 'object' && error !== null ? (error as ErrorLike) : {};
  const code = e.name && e.name !== 'Error' && e.name !== 'TypeError' ? e.name : (e.Code ?? e.code ?? '');
  const message = typeof error === 'string' ? error : (e.message ?? '');
  const status = e.$metadata?.httpStatusCode;
  const technical = [code, status ? `HTTP ${status}` : '', message].filter(Boolean).join(' · ') || String(error);
  const lower = `${code} ${message}`.toLowerCase();

  if (AUTH_CODES.includes(code) || status === 403 || lower.includes('accessdenied') || /\b403\b/.test(lower)) {
    return {
      kind: 'auth',
      title: 'Access denied',
      message: 'The server refused the access key or secret, or the key has no access to this bucket.',
      reason: 'access denied',
      icon: 'lock-outline',
      technical,
    };
  }
  if (lower.includes('iso-8859-1')) {
    // s3Service sends CopySource unencoded: keys with accents, dashes or emoji can't be copied or renamed.
    return {
      kind: 'other',
      title: 'Name not supported',
      message: 'Items whose name has accents, special dashes or emoji can’t be copied or renamed yet.',
      reason: 'items whose name has accents, special dashes or emoji can’t be copied or renamed yet',
      icon: 'alert-circle-outline',
      technical,
    };
  }
  if (code === 'NoSuchBucket' || lower.includes('nosuchbucket')) {
    return {
      kind: 'bucket',
      title: 'Bucket not found',
      message: bucketName
        ? `There is no bucket named “${bucketName}” at this endpoint. Check the bucket name and region.`
        : 'This bucket no longer exists at this endpoint.',
      reason: 'bucket not found',
      icon: 'database-off-outline',
      technical,
    };
  }
  if (code === 'NoSuchKey' || code === 'NotFound' || status === 404) {
    return {
      kind: 'notFound',
      title: 'Not found',
      message: 'This item no longer exists. It may have been moved or deleted.',
      reason: 'no longer exists',
      icon: 'file-question-outline',
      technical,
    };
  }
  if (NETWORK_PATTERNS.some((p) => lower.includes(p)) || code === 'TimeoutError' || code === 'NetworkingError') {
    return {
      kind: 'network',
      title: 'Can’t reach the server',
      message: 'Check your internet connection. If it works, the endpoint may be down or mistyped.',
      reason: 'network connection lost',
      icon: 'wifi-off',
      technical,
    };
  }
  return {
    kind: 'other',
    title: 'Couldn’t load this folder',
    message: message || 'The server returned an error.',
    reason: message ? message.replace(/\.$/, '') : 'unknown error',
    icon: 'alert-circle-outline',
    technical,
  };
}
