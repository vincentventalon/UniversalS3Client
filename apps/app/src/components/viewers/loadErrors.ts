/**
 * Turns a failed object download (HTTP status + S3 XML body, or a thrown
 * error) into plain words for an ErrorState. Pure: tested in __tests__.
 */
import type { IconName } from '../../ui';

export interface LoadErrorInfo {
  title: string;
  message: string;
  icon: IconName;
  /** Raw details for "Show Details". */
  details: string;
  /** True when retrying has a chance of working (network, timeouts, 5xx). */
  transient: boolean;
}

/** Thrown by the content loader when the response is not 2xx. */
export class HttpError extends Error {
  status: number;
  body: string;
  constructor(status: number, body: string) {
    super(`HTTP ${status}`);
    this.name = 'HttpError';
    this.status = status;
    this.body = body;
  }
}

/** The <Code> of an S3 XML error body ("AccessDenied", "NoSuchKey"…), if any. */
export function s3ErrorCode(body: string): string | null {
  const match = /<Code>([^<]+)<\/Code>/.exec(body);
  return match ? match[1].trim() : null;
}

function s3ErrorMessage(body: string): string | null {
  const match = /<Message>([^<]+)<\/Message>/.exec(body);
  return match ? match[1].trim() : null;
}

export function describeLoadError(error: unknown): LoadErrorInfo {
  if (error instanceof HttpError) {
    const code = s3ErrorCode(error.body);
    const serverMessage = s3ErrorMessage(error.body);
    const details = [`HTTP ${error.status}`, code, serverMessage].filter(Boolean).join(' · ');
    const lowerBody = error.body.toLowerCase();

    if (code === 'RequestTimeTooSkewed') {
      return {
        title: 'Check the date and time',
        message:
          'The storage provider rejected the request because this device’s clock is off. Set the date and time automatically, then try again.',
        icon: 'clock-alert-outline',
        details,
        transient: false,
      };
    }
    if (code === 'ExpiredToken' || code === 'TokenRefreshRequired' || lowerBody.includes('request has expired')) {
      return {
        title: 'The link expired',
        message: 'The temporary download link expired before the file finished loading. Try again to get a fresh one.',
        icon: 'timer-sand-complete',
        details,
        transient: true,
      };
    }
    if (code === 'SignatureDoesNotMatch' || code === 'InvalidAccessKeyId') {
      return {
        title: 'Couldn’t sign in to the bucket',
        message: 'The access key or secret key of this connection looks wrong. Check them in the connection settings.',
        icon: 'key-alert-outline',
        details,
        transient: false,
      };
    }
    if (error.status === 403 || code === 'AccessDenied') {
      return {
        title: 'Access denied',
        message:
          'This connection’s keys aren’t allowed to read this file. Check the key’s permissions with your provider.',
        icon: 'lock-alert-outline',
        details,
        transient: false,
      };
    }
    if (error.status === 404 || code === 'NoSuchKey') {
      return {
        title: 'File not found',
        message: 'It may have been moved, renamed or deleted. Go back and refresh the folder.',
        icon: 'file-question-outline',
        details,
        transient: false,
      };
    }
    if (error.status >= 500) {
      return {
        title: 'The storage provider had a problem',
        message: 'It answered with an error. This is usually temporary: try again in a moment.',
        icon: 'cloud-alert-outline',
        details,
        transient: true,
      };
    }
    return {
      title: 'Couldn’t load the file',
      message: serverMessage ?? `The storage provider answered with an error (HTTP ${error.status}).`,
      icon: 'alert-circle-outline',
      details,
      transient: true,
    };
  }

  const raw = error instanceof Error ? error.message : String(error ?? 'Unknown error');
  const lower = raw.toLowerCase();
  if (
    lower.includes('network request failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('network error') ||
    lower.includes('internet connection') ||
    lower.includes('load failed')
  ) {
    return {
      title: 'You’re offline',
      message: 'Couldn’t reach the storage provider. Check your connection, then try again.',
      icon: 'wifi-off',
      details: raw,
      transient: true,
    };
  }
  if (lower.includes('timeout') || lower.includes('timed out')) {
    return {
      title: 'This is taking too long',
      message: 'The storage provider didn’t answer in time. Try again.',
      icon: 'timer-sand',
      details: raw,
      transient: true,
    };
  }
  return {
    title: 'Couldn’t load the file',
    message: 'Something went wrong while downloading it. Try again.',
    icon: 'alert-circle-outline',
    details: raw,
    transient: true,
  };
}

/** Short one-line reason for a toast ("Access denied", "You’re offline"). */
export function shortErrorReason(error: unknown): string {
  return describeLoadError(error).title;
}

/**
 * Short lower-case reason for a failed action (rename, delete, link), from an
 * AWS SDK error or a fetch error: "access denied", "you’re offline"…
 */
export function actionErrorReason(error: unknown): string {
  const e = (error ?? {}) as {
    name?: string;
    Code?: string;
    message?: string;
    $metadata?: { httpStatusCode?: number };
  };
  const code = e.Code ?? e.name;
  const status = e.$metadata?.httpStatusCode;
  const message = (e.message ?? '').toLowerCase();
  if (code === 'AccessDenied' || status === 403) return 'access denied';
  if (code === 'NoSuchKey' || code === 'NotFound' || status === 404) return 'the file no longer exists';
  if (code === 'NoSuchBucket') return 'the bucket no longer exists';
  if (code === 'SignatureDoesNotMatch' || code === 'InvalidAccessKeyId') return 'the connection’s keys were refused';
  if (message.includes('network') || message.includes('failed to fetch') || message.includes('internet')) {
    return 'you’re offline';
  }
  if (status && status >= 500) return 'the storage provider had a problem';
  return 'something went wrong';
}

/** Heuristic for files with an unknown extension: text if no NUL byte and almost no replacement characters. */
export function looksLikeText(sample: string): boolean {
  if (sample.length === 0) return true;
  if (sample.includes('\u0000')) return false;
  let bad = 0;
  for (let i = 0; i < sample.length; i++) {
    const code = sample.charCodeAt(i);
    if (code === 0xfffd || (code < 0x20 && code !== 9 && code !== 10 && code !== 13 && code !== 12)) bad++;
  }
  return bad / sample.length < 0.01;
}
