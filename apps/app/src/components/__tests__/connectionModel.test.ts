import { extractBucketName } from '../../services/s3Service';
import { S3Provider } from '../../types';
import {
  buildConnectionName,
  buildProvider,
  ConnectionTimeoutError,
  connectionSubtitle,
  describeConnectionError,
  draftFromProvider,
  emptyDraft,
  findDuplicate,
  firstInvalidField,
  getBucketName,
  getProviderRequirements,
  isRetiredProvider,
  isUnchanged,
  matchesQuery,
  normalizeAccountId,
  normalizeBucket,
  normalizeClusterId,
  normalizeDraft,
  normalizeEndpoint,
  normalizeNamespace,
  sortedProviderTypes,
  switchProvider,
  validateBucket,
  validateDraft,
  withTimeout,
} from '../connectionModel';

// The AWS SDK ships ESM that Jest doesn't transform; the model only needs the real
// `extractBucketName` from s3Service, which never touches the SDK. (jest.mock is hoisted.)
jest.mock('@aws-sdk/client-s3', () => ({}));
jest.mock('@aws-sdk/lib-storage', () => ({}));
jest.mock('@aws-sdk/s3-request-presigner', () => ({}));

const minio: S3Provider = {
  id: 'p1',
  name: 'MinIO - demo-bucket',
  type: 'minio',
  endpoint: 'https://127.0.0.1:9100',
  accessKey: 'S3RVER',
  secretKey: 'S3RVER',
  customEndpoint: '127.0.0.1:9100',
};

describe('stored name format (Keychain compatibility)', () => {
  it('builds "<Provider Name> - <bucket>" exactly as before', () => {
    expect(buildConnectionName('aws', 'my-bucket')).toBe('AWS - my-bucket');
    expect(buildConnectionName('cloudflare', 'assets')).toBe('Cloudflare R2 - assets');
    expect(buildConnectionName('google', 'ml')).toBe('Google Cloud Storage - ml');
    expect(buildConnectionName('idrive', 'photos')).toBe('iDrive e2 - photos');
  });

  it('round-trips through the file browser parser for every provider', () => {
    // Azure is no longer offered, but connections saved for it are still read.
    for (const type of sortedProviderTypes('azure')) {
      const provider = { ...minio, type, name: buildConnectionName(type, 'some.bucket-name_1') };
      expect(extractBucketName(provider)).toBe('some.bucket-name_1');
      expect(getBucketName(provider)).toBe(extractBucketName(provider));
    }
  });

  it('reads legacy names the way the file browser opens them', () => {
    expect(getBucketName({ ...minio, type: 'digitalocean', name: 'DigitalOcean - media (nyc3)' })).toBe('media');
    expect(getBucketName({ ...minio, type: 'hetzner', name: 'Hetzner - Backups' })).toBe('backups');
    expect(getBucketName({ ...minio, type: 'aws', name: 'AWS - Legacy_Bucket' })).toBe('Legacy_Bucket');
  });

  it('saves the same shape as the old form (no extra keys, empty → undefined)', () => {
    const draft = normalizeDraft({
      ...emptyDraft('minio'),
      bucket: ' demo-bucket ',
      accessKey: ' S3RVER\n',
      secretKey: 'S3RVER ',
      customEndpoint: 'https://127.0.0.1:9100/',
    });
    const provider = buildProvider(draft, 'id-1');
    expect(provider).toEqual({
      id: 'id-1',
      name: 'MinIO - demo-bucket',
      type: 'minio',
      endpoint: 'https://127.0.0.1:9100',
      accessKey: 'S3RVER',
      secretKey: 'S3RVER',
      region: undefined,
      accountId: undefined,
      namespace: undefined,
      locationHint: undefined,
      clusterId: undefined,
      customEndpoint: '127.0.0.1:9100',
    });
    expect(Object.keys(JSON.parse(JSON.stringify(provider))).sort()).toEqual(
      ['accessKey', 'customEndpoint', 'endpoint', 'id', 'name', 'secretKey', 'type'].sort()
    );
  });

  it('keeps an edited connection identical when nothing changed (location hint included)', () => {
    const r2: S3Provider = {
      id: 'r2',
      name: 'Cloudflare R2 - assets',
      type: 'cloudflare',
      endpoint: 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com',
      accessKey: 'k',
      secretKey: 's',
      region: 'auto',
      accountId: '0123456789abcdef0123456789abcdef',
      locationHint: 'weur',
    };
    const draft = normalizeDraft(draftFromProvider(r2));
    expect(isUnchanged(r2, draft)).toBe(true);
    expect(buildProvider(draft, r2.id)).toEqual({
      ...r2,
      namespace: undefined,
      clusterId: undefined,
      customEndpoint: undefined,
    });
    expect(isUnchanged(r2, { ...draft, bucket: 'other' })).toBe(false);
  });

  it('repairs a legacy custom endpoint stored with its scheme when edited', () => {
    const legacy: S3Provider = {
      ...minio,
      type: 'idrive',
      name: 'iDrive e2 - photos',
      endpoint: 'https://https://x0x0.va.idrivee2-12.com',
      customEndpoint: 'https://x0x0.va.idrivee2-12.com',
    };
    const provider = buildProvider(normalizeDraft(draftFromProvider(legacy)), legacy.id);
    expect(provider.endpoint).toBe('https://x0x0.va.idrivee2-12.com');
    expect(connectionSubtitle(legacy)).toBe('iDrive e2 · x0x0.va.idrivee2-12.com');
  });
});

describe('provider requirements', () => {
  it('derives the fields from the endpoint pattern', () => {
    expect(getProviderRequirements('aws')).toEqual({ region: 'pick' });
    expect(getProviderRequirements('cloudflare').region).toBe('fixed');
    expect(getProviderRequirements('cloudflare').accountId?.label).toBe('Account ID');
    expect(getProviderRequirements('azure').accountId?.label).toBe('Storage account');
    expect(getProviderRequirements('oracle').namespace).toBeDefined();
    expect(getProviderRequirements('linode').clusterId).toBeDefined();
    expect(getProviderRequirements('minio').region).toBe('optional-text');
    expect(getProviderRequirements('idrive').customEndpoint?.label).toBe('Endpoint');
  });

  it('pre-selects the only region of single-region providers', () => {
    expect(emptyDraft('cloudflare').region).toBe('auto');
    expect(emptyDraft('minio').region).toBe('');
    expect(emptyDraft('aws').region).toBe('');
  });

  it('sorts providers by name for the picker', () => {
    const names = sortedProviderTypes();
    expect(names[0]).toBe('aws');
    expect(names).toHaveLength(14);
    expect(names.indexOf('idrive')).toBeLessThan(names.indexOf('linode'));
  });

  it('no longer offers Azure, which has no S3 API', () => {
    expect(isRetiredProvider('azure')).toBe(true);
    expect(isRetiredProvider('aws')).toBe(false);
    expect(sortedProviderTypes()).not.toContain('azure');
  });

  it('still reads an Azure connection saved by an older version', () => {
    const saved: S3Provider = {
      id: 'old',
      name: 'Azure - reports',
      type: 'azure',
      endpoint: 'https://acct.blob.core.windows.net',
      accessKey: 'a',
      secretKey: 's',
      region: 'westeurope',
      accountId: 'acct',
    };
    expect(getBucketName(saved)).toBe('reports');
    expect(connectionSubtitle(saved)).toBe('Azure · West Europe');
    expect(matchesQuery(saved, 'azure')).toBe(true);
    const draft = draftFromProvider(saved);
    expect(draft.type).toBe('azure');
    expect(isUnchanged(saved, normalizeDraft(draft))).toBe(true);
    // Editing it keeps Azure in the picker, in alphabetical order, so the form can name it.
    const kept = sortedProviderTypes('azure');
    expect(kept).toHaveLength(15);
    expect(kept.indexOf('azure')).toBe(kept.indexOf('aws') + 1);
  });

  it('keeps bucket, keys and a shared region when switching provider', () => {
    const draft = { ...emptyDraft('aws'), bucket: 'b', accessKey: 'a', secretKey: 's', region: 'us-east-1' };
    const wasabi = switchProvider(draft, 'wasabi');
    expect(wasabi).toMatchObject({ type: 'wasabi', bucket: 'b', accessKey: 'a', secretKey: 's', region: 'us-east-1' });
    const hetzner = switchProvider(draft, 'hetzner');
    expect(hetzner.region).toBe('');
    const r2 = switchProvider({ ...draft, customEndpoint: 'x' }, 'cloudflare');
    expect(r2).toMatchObject({ region: 'auto', customEndpoint: '' });
  });
});

describe('paste-friendly normalisation', () => {
  it('cleans bucket names without hiding typos', () => {
    expect(normalizeBucket('  my-bucket \n')).toBe('my-bucket');
    expect(normalizeBucket('s3://my-bucket/')).toBe('my-bucket');
    expect(normalizeBucket('my bucket')).toBe('my bucket');
  });

  it('strips schemes and trailing slashes from endpoints and flags http', () => {
    expect(normalizeEndpoint(' https://minio.example.com:9000/ ')).toEqual({
      host: 'minio.example.com:9000',
      hadHttp: false,
    });
    expect(normalizeEndpoint('http://10.0.0.5:9000')).toEqual({ host: '10.0.0.5:9000', hadHttp: true });
    expect(normalizeEndpoint('HTTPS://https://x.example.com')).toEqual({ host: 'x.example.com', hadHttp: false });
  });

  it('extracts IDs from pasted endpoint URLs', () => {
    expect(normalizeAccountId('cloudflare', 'https://abc123.r2.cloudflarestorage.com/my-bucket')).toBe('abc123');
    expect(normalizeAccountId('cloudflare', ' abc123 ')).toBe('abc123');
    expect(normalizeAccountId('azure', 'https://acct.blob.core.windows.net')).toBe('acct');
    expect(normalizeNamespace('https://ns1.compat.objectstorage.eu-frankfurt-1.oraclecloud.com')).toBe('ns1');
    expect(normalizeClusterId('us-east-1.linodeobjects.com')).toBe('us-east-1');
  });

  it('drops every whitespace in keys', () => {
    const d = normalizeDraft({ ...emptyDraft('aws'), accessKey: ' AKIA\nEXAMPLE ', secretKey: '\tsecret ' });
    expect(d.accessKey).toBe('AKIAEXAMPLE');
    expect(d.secretKey).toBe('secret');
  });
});

describe('validation', () => {
  it('requires every field of the chosen provider', () => {
    expect(validateDraft(emptyDraft('aws'))).toEqual({
      bucket: 'Enter the bucket name.',
      region: 'Choose a region.',
      accessKey: 'Enter the access key.',
      secretKey: 'Enter the secret key.',
    });
    const r2 = validateDraft(emptyDraft('cloudflare'));
    expect(r2.region).toBeUndefined();
    expect(r2.accountId).toBe('Enter your Cloudflare account ID.');
    expect(validateDraft(emptyDraft('minio')).endpoint).toBe('Enter the server address.');
    expect(validateDraft(emptyDraft('minio')).region).toBeUndefined();
    expect(validateDraft(emptyDraft('oracle')).namespace).toBeDefined();
    expect(validateDraft(emptyDraft('linode')).clusterId).toBeDefined();
  });

  it('explains bad bucket names', () => {
    expect(validateBucket('photos/2024')).toMatch(/without a folder path/);
    expect(validateBucket('my bucket')).toMatch(/only use letters/);
    expect(validateBucket('ab')).toMatch(/at least 3/);
    expect(validateBucket('Legacy_Bucket.v2')).toBeUndefined();
  });

  it('checks host names and IDs', () => {
    const minioDraft = { ...emptyDraft('minio'), bucket: 'b12', accessKey: 'a', secretKey: 's' };
    expect(validateDraft({ ...minioDraft, customEndpoint: 'minio.example.com:9000' })).toEqual({});
    expect(validateDraft({ ...minioDraft, customEndpoint: '[::1]:9000' })).toEqual({});
    expect(validateDraft({ ...minioDraft, customEndpoint: 'my server' }).endpoint).toBeDefined();
    expect(validateDraft({ ...minioDraft, customEndpoint: 'h', region: 'eu west' }).region).toBeDefined();
    const r2 = { ...emptyDraft('cloudflare'), bucket: 'b12', accessKey: 'a', secretKey: 's' };
    expect(validateDraft({ ...r2, accountId: 'abc.def' }).accountId).toBeDefined();
  });

  it('points at the first invalid field in screen order', () => {
    expect(firstInvalidField({ secretKey: 'x', bucket: 'y' })).toBe('bucket');
    expect(firstInvalidField({ secretKey: 'x', endpoint: 'y' })).toBe('endpoint');
    expect(firstInvalidField({})).toBeUndefined();
  });
});

describe('list helpers', () => {
  it('finds a duplicate of the same bucket, endpoint and key', () => {
    const copy = { ...minio, id: 'p2' };
    expect(findDuplicate([minio], copy)?.id).toBe('p1');
    expect(findDuplicate([minio], copy, 'p1')).toBeUndefined();
    expect(findDuplicate([minio], { ...copy, accessKey: 'other' })).toBeUndefined();
    expect(findDuplicate([minio], { ...copy, name: 'MinIO - second-bucket' })).toBeUndefined();
  });

  it('describes where a bucket lives', () => {
    expect(connectionSubtitle(minio)).toBe('MinIO · 127.0.0.1:9100');
    expect(
      connectionSubtitle({
        ...minio,
        type: 'aws',
        name: 'AWS - b',
        endpoint: 'https://s3.eu-west-3.amazonaws.com',
        region: 'eu-west-3',
      })
    ).toBe('AWS · eu-west-3 (Paris)');
    expect(connectionSubtitle({ ...minio, type: 'cloudflare', region: 'auto' })).toBe('Cloudflare R2');
    expect(connectionSubtitle({ ...minio, type: 'aws', region: 'xx-new-1' })).toBe('AWS · xx-new-1');
  });

  it('searches bucket, provider, region and endpoint', () => {
    expect(matchesQuery(minio, 'demo')).toBe(true);
    expect(matchesQuery(minio, 'MINIO')).toBe(true);
    expect(matchesQuery(minio, '9100')).toBe(true);
    expect(matchesQuery({ ...minio, type: 'aws', region: 'eu-west-3' }, 'paris')).toBe(true);
    expect(matchesQuery(minio, 'nothing')).toBe(false);
    expect(matchesQuery(minio, '  ')).toBe(true);
  });
});

describe('connection errors in human terms', () => {
  const aws = { ...emptyDraft('aws'), bucket: 'photos', region: 'us-east-1', accessKey: 'a', secretKey: 's' };
  const minioDraft = {
    ...emptyDraft('minio'),
    bucket: 'photos',
    customEndpoint: 'minio.local:9000',
    accessKey: 'a',
    secretKey: 's',
  };
  const sdkError = (name: string, status: number, extra: object = {}) =>
    Object.assign(new Error(`${name} message`), { name, $metadata: { httpStatusCode: status }, ...extra });

  it('maps credential errors to their field', () => {
    expect(describeConnectionError(sdkError('InvalidAccessKeyId', 403), aws)).toMatchObject({
      field: 'accessKey',
      title: 'Access key not recognised',
    });
    expect(describeConnectionError(sdkError('SignatureDoesNotMatch', 403), aws)).toMatchObject({
      field: 'secretKey',
      title: 'Wrong secret key',
    });
    expect(describeConnectionError(sdkError('AccessDenied', 403), aws).title).toBe('Access denied');
    expect(describeConnectionError(sdkError('Weird', 401), aws).title).toBe('Access denied');
  });

  it('maps a missing bucket to the bucket field', () => {
    const p = describeConnectionError(sdkError('NoSuchBucket', 404), aws);
    expect(p).toMatchObject({ field: 'bucket', title: 'Bucket not found' });
    expect(p.message).toContain('“photos”');
    expect(p.message).toContain('us-east-1 (N. Virginia)');
    expect(describeConnectionError(sdkError('NotFound', 404), minioDraft).field).toBe('bucket');
  });

  it('suggests the right region when the server says it', () => {
    const redirect = sdkError('PermanentRedirect', 301, {
      $response: { statusCode: 301, headers: { 'x-amz-bucket-region': 'eu-west-1' } },
    });
    expect(describeConnectionError(redirect, aws)).toMatchObject({
      field: 'region',
      title: 'Wrong region',
      suggestedRegion: 'eu-west-1',
    });
    const malformed = sdkError('AuthorizationHeaderMalformed', 400, {
      message: "the region 'us-east-1' is wrong; expecting 'eu-west-3'",
    });
    expect(describeConnectionError(malformed, aws).suggestedRegion).toBe('eu-west-3');
  });

  it('tells unreachable hosts and offline apart', () => {
    const net = new TypeError('Network request failed');
    expect(describeConnectionError(net, minioDraft)).toMatchObject({
      field: 'endpoint',
      title: "Couldn't reach the server",
    });
    expect(describeConnectionError(new TypeError('Failed to fetch'), aws)).toMatchObject({
      field: undefined,
      title: "Couldn't reach the server",
    });
    expect(describeConnectionError(net, minioDraft, { offline: true }).title).toBe("You're offline");
    const r2 = { ...emptyDraft('cloudflare'), bucket: 'b', accountId: 'abc', accessKey: 'a', secretKey: 's' };
    expect(describeConnectionError(net, r2).field).toBe('accountId');
    const nodeErr = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:9199'), { name: 'Error' });
    expect(describeConnectionError(nodeErr, minioDraft).title).toBe("Couldn't reach the server");
  });

  it('reports timeouts, server errors and unknown errors', () => {
    expect(describeConnectionError(new ConnectionTimeoutError(20), minioDraft)).toMatchObject({
      field: 'endpoint',
      title: 'No answer from the server',
    });
    expect(describeConnectionError(new ConnectionTimeoutError(20), minioDraft).message).toContain('20 seconds');
    expect(describeConnectionError(sdkError('InternalError', 500), aws).title).toBe('AWS is having trouble');
    const unknown = describeConnectionError(sdkError('SomethingNew', 400), aws);
    expect(unknown.title).toBe("Couldn't connect");
    expect(unknown.details).toContain('SomethingNew');
    expect(describeConnectionError('boom', aws).title).toBe("Couldn't connect");
  });
});

describe('withTimeout', () => {
  it('rejects slow promises and passes fast ones through', async () => {
    await expect(withTimeout(Promise.resolve(1), 50)).resolves.toBe(1);
    await expect(withTimeout(new Promise(() => {}), 10)).rejects.toBeInstanceOf(ConnectionTimeoutError);
    await expect(withTimeout(Promise.reject(new Error('x')), 50)).rejects.toThrow('x');
  });
});
