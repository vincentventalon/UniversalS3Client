import { actionErrorReason, describeLoadError, HttpError, looksLikeText, s3ErrorCode } from '../loadErrors';

const xml = (code: string, message = 'msg') =>
  `<?xml version="1.0"?><Error><Code>${code}</Code><Message>${message}</Message></Error>`;

describe('describeLoadError', () => {
  it('explains S3 error responses', () => {
    expect(describeLoadError(new HttpError(403, xml('AccessDenied'))).title).toBe('Access denied');
    expect(describeLoadError(new HttpError(404, xml('NoSuchKey'))).title).toBe('File not found');
    expect(describeLoadError(new HttpError(403, xml('RequestTimeTooSkewed'))).title).toMatch(/date and time/);
    expect(describeLoadError(new HttpError(403, xml('AccessDenied', 'Request has expired'))).title).toBe(
      'The link expired'
    );
    expect(describeLoadError(new HttpError(403, xml('SignatureDoesNotMatch'))).title).toMatch(/sign in/);
    const server = describeLoadError(new HttpError(503, ''));
    expect(server.transient).toBe(true);
    expect(server.details).toBe('HTTP 503');
  });
  it('recognises offline and timeouts', () => {
    expect(describeLoadError(new TypeError('Network request failed')).icon).toBe('wifi-off');
    expect(describeLoadError(new TypeError('Failed to fetch')).title).toMatch(/offline/);
    expect(describeLoadError(new Error('Request timed out')).title).toMatch(/too long/);
    expect(describeLoadError('weird').title).toBe('Couldn’t load the file');
  });
  it('reads the S3 error code', () => {
    expect(s3ErrorCode(xml('NoSuchKey'))).toBe('NoSuchKey');
    expect(s3ErrorCode('nope')).toBeNull();
  });
});

describe('actionErrorReason', () => {
  it('maps SDK errors to short reasons', () => {
    expect(actionErrorReason({ name: 'AccessDenied' })).toBe('access denied');
    expect(actionErrorReason({ name: 'X', $metadata: { httpStatusCode: 404 } })).toBe('the file no longer exists');
    expect(actionErrorReason(new TypeError('Failed to fetch'))).toBe('you’re offline');
    expect(actionErrorReason(undefined)).toBe('something went wrong');
  });
});

describe('looksLikeText', () => {
  it('accepts text and rejects binary', () => {
    expect(looksLikeText('[package]\nname = "x"\n')).toBe(true);
    expect(looksLikeText('PK\u0003\u0004\u0000\u0000')).toBe(false);
    expect(looksLikeText('���'.repeat(10) + 'abc')).toBe(false);
  });
});
