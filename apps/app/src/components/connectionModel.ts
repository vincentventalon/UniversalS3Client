// Pure logic behind the add / edit connection form and the home list.
// No React here: everything is unit-tested in __tests__/connectionModel.test.ts.
//
// Storage compatibility (hard rule): a connection is saved as an `S3Provider`, with the bucket
// embedded in `name` as "<Provider Name> - <bucket>". `extractBucketName` (s3Service) parses it
// back; every screen that opens a bucket relies on that, so `buildProvider` keeps the exact format.
import { generateEndpoint, getProviderConfig, PROVIDER_CONFIGS } from '../config/providers';
import { extractBucketName } from '../services/s3Service';
import { S3Provider, S3ProviderType } from '../types';

export type ConnectionField =
  'bucket' | 'region' | 'endpoint' | 'accountId' | 'namespace' | 'clusterId' | 'accessKey' | 'secretKey';

export type FieldErrors = Partial<Record<ConnectionField, string>>;

/** What the form edits. Every value is a plain string; empty means "not set". */
export interface ConnectionDraft {
  type: S3ProviderType;
  bucket: string;
  region: string;
  accessKey: string;
  secretKey: string;
  accountId: string;
  namespace: string;
  clusterId: string;
  customEndpoint: string;
  /** Not editable (R2 location hints only matter when creating a bucket); kept as stored. */
  locationHint: string;
}

// ---------------------------------------------------------------------------
// Providers: what each one needs
// ---------------------------------------------------------------------------

export interface TextFieldSpec {
  label: string;
  placeholder: string;
  helper: string;
  required: string;
}

export interface ProviderRequirements {
  /** 'pick': choose from the list (required). 'fixed': single value, chosen for the user.
   *  'optional-text': free text, may stay empty (custom endpoints). */
  region: 'pick' | 'fixed' | 'optional-text';
  customEndpoint?: TextFieldSpec;
  accountId?: TextFieldSpec;
  namespace?: TextFieldSpec;
  clusterId?: TextFieldSpec;
}

const ACCOUNT_ID: Partial<Record<S3ProviderType, TextFieldSpec>> = {
  cloudflare: {
    label: 'Account ID',
    placeholder: '32-character ID',
    helper: 'Cloudflare dashboard → R2 → Account Details. Pasting the S3 API URL works too.',
    required: 'Enter your Cloudflare account ID.',
  },
  azure: {
    label: 'Storage account',
    placeholder: 'mystorageaccount',
    helper: 'The name in <account>.blob.core.windows.net.',
    required: 'Enter the storage account name.',
  },
};

const ENDPOINT: Partial<Record<S3ProviderType, TextFieldSpec>> = {
  minio: {
    label: 'Server',
    placeholder: 'minio.example.com:9000',
    helper: 'Host name, with the port if needed. The app connects over HTTPS.',
    required: 'Enter the server address.',
  },
  idrive: {
    label: 'Endpoint',
    placeholder: 'x0x0.va.idrivee2-12.com',
    helper: 'Shown next to your region in the iDrive e2 console.',
    required: 'Enter your iDrive e2 endpoint.',
  },
};

const DEFAULT_ENDPOINT: TextFieldSpec = {
  label: 'Endpoint',
  placeholder: 's3.example.com',
  helper: 'Host name, with the port if needed. The app connects over HTTPS.',
  required: 'Enter the endpoint.',
};

export function getProviderRequirements(type: S3ProviderType): ProviderRequirements {
  const config = getProviderConfig(type);
  const pattern = config.endpointPattern;
  const req: ProviderRequirements = { region: 'pick' };
  if (pattern.includes('{customEndpoint}')) {
    req.region = 'optional-text';
    req.customEndpoint = ENDPOINT[type] ?? DEFAULT_ENDPOINT;
  } else if (config.regions.length <= 1) {
    req.region = 'fixed';
  }
  if (pattern.includes('{accountId}')) {
    req.accountId = ACCOUNT_ID[type] ?? {
      label: 'Account ID',
      placeholder: 'account-id',
      helper: 'Part of your storage endpoint.',
      required: 'Enter your account ID.',
    };
  }
  if (pattern.includes('{namespace}')) {
    req.namespace = {
      label: 'Namespace',
      placeholder: 'axaxnpcrorw5',
      helper: 'OCI Console → Tenancy details → Object Storage namespace.',
      required: 'Enter your Object Storage namespace.',
    };
  }
  if (pattern.includes('{clusterId}')) {
    req.clusterId = {
      label: 'Cluster ID',
      placeholder: 'us-east-1',
      helper: 'The first part of the bucket hostname. Usually the same as the region.',
      required: 'Enter the cluster ID.',
    };
  }
  return req;
}

/** Second line in the provider picker. */
export const PROVIDER_DESCRIPTIONS: Record<S3ProviderType, string> = {
  aws: 'Amazon S3',
  azure: 'Azure Blob Storage',
  backblaze: 'B2 Cloud Storage',
  cloudflare: 'R2 object storage',
  digitalocean: 'Spaces',
  google: 'Cloud Storage, with HMAC keys',
  hetzner: 'Object Storage',
  ibm: 'Cloud Object Storage',
  idrive: 'S3-compatible storage',
  linode: 'Akamai Object Storage',
  minio: 'Self-hosted or any S3-compatible server',
  oracle: 'OCI Object Storage',
  scaleway: 'Object Storage',
  vultr: 'Object Storage',
  wasabi: 'Hot Cloud Storage',
};

/**
 * Providers the app no longer offers. Azure Blob Storage has no S3 API, so a connection to it can
 * never answer. The type and its config stay, so that a connection saved by an older version still
 * loads, shows its name and can be removed; it is only left out of the picker.
 */
const RETIRED_PROVIDERS: readonly S3ProviderType[] = ['azure'];

export function isRetiredProvider(type: S3ProviderType): boolean {
  return RETIRED_PROVIDERS.includes(type);
}

/**
 * Providers sorted by display name (case-insensitive) for the picker, without the retired ones.
 * `keep` is the type of the connection being edited: it stays listed even when retired, so the
 * form can still name it.
 */
export function sortedProviderTypes(keep?: S3ProviderType): S3ProviderType[] {
  return (Object.keys(PROVIDER_CONFIGS) as S3ProviderType[])
    .filter((type) => type === keep || !isRetiredProvider(type))
    .sort((a, b) => PROVIDER_CONFIGS[a].name.localeCompare(PROVIDER_CONFIGS[b].name, 'en', { sensitivity: 'base' }));
}

// ---------------------------------------------------------------------------
// Drafts
// ---------------------------------------------------------------------------

export function emptyDraft(type: S3ProviderType = 'aws'): ConnectionDraft {
  return withProviderDefaults({
    type,
    bucket: '',
    region: '',
    accessKey: '',
    secretKey: '',
    accountId: '',
    namespace: '',
    clusterId: '',
    customEndpoint: '',
    locationHint: '',
  });
}

/** Pre-selects the only region of single-region providers (Cloudflare R2: "auto"). */
function withProviderDefaults(draft: ConnectionDraft): ConnectionDraft {
  const req = getProviderRequirements(draft.type);
  if (req.region === 'fixed' && !draft.region) {
    const only = getProviderConfig(draft.type).regions[0];
    if (only) return { ...draft, region: only.value };
  }
  return draft;
}

/** Form values for an existing connection. The bucket is the one the app actually opens. */
export function draftFromProvider(provider: S3Provider): ConnectionDraft {
  return withProviderDefaults({
    type: provider.type,
    bucket: getBucketName(provider),
    region: provider.region ?? '',
    accessKey: provider.accessKey ?? '',
    secretKey: provider.secretKey ?? '',
    accountId: provider.accountId ?? '',
    namespace: provider.namespace ?? '',
    clusterId: provider.clusterId ?? '',
    customEndpoint: provider.customEndpoint ?? '',
    locationHint: provider.locationHint ?? '',
  });
}

/**
 * Switching provider mid-form keeps the bucket and the keys, keeps the region when the new
 * provider has it too, and clears the provider-specific fields.
 */
export function switchProvider(draft: ConnectionDraft, type: S3ProviderType): ConnectionDraft {
  if (type === draft.type) return draft;
  const config = getProviderConfig(type);
  const req = getProviderRequirements(type);
  const keepRegion = req.region === 'pick' && config.regions.some((r) => r.value === draft.region);
  return withProviderDefaults({
    ...draft,
    type,
    region: keepRegion ? draft.region : '',
    accountId: '',
    namespace: '',
    clusterId: '',
    customEndpoint: '',
    locationHint: '',
  });
}

// ---------------------------------------------------------------------------
// Normalisation (paste-friendly)
// ---------------------------------------------------------------------------

/** Access keys never contain whitespace: drop it (pasted line breaks, spaces). */
export function stripWhitespace(value: string): string {
  return value.replace(/\s+/g, '');
}

/**
 * "s3://my-bucket/", " my-bucket " → "my-bucket". Only the ends are trimmed: a space inside a
 * name is a typo the user must see (validation flags it), not something to silently remove.
 */
export function normalizeBucket(value: string): string {
  return value
    .trim()
    .replace(/^s3:\/\//i, '')
    .replace(/\/+$/, '');
}

/** "https://minio.example.com:9000/" → host "minio.example.com:9000"; flags a pasted http://. */
export function normalizeEndpoint(value: string): { host: string; hadHttp: boolean } {
  const compact = value.trim();
  const hadHttp = /^http:\/\//i.test(compact);
  const host = compact.replace(/^(?:[a-z][a-z0-9+.-]*:\/\/)+/i, '').replace(/\/+$/, '');
  return { host, hadHttp };
}

/** Accepts a pasted endpoint URL in the account / namespace / cluster fields and keeps the ID. */
export function normalizeAccountId(type: S3ProviderType, value: string): string {
  const compact = value.trim();
  const fromUrl = (re: RegExp) => {
    const m = compact.match(re);
    return m ? m[1] : compact;
  };
  if (type === 'cloudflare') return fromUrl(/^(?:https?:\/\/)?([^./]+)\.r2\.cloudflarestorage\.com/i);
  if (type === 'azure') return fromUrl(/^(?:https?:\/\/)?([^./]+)\.blob\.core\.windows\.net/i);
  return compact;
}

export function normalizeNamespace(value: string): string {
  return value.trim().replace(/^(?:https?:\/\/)?([^./]+)\.compat\.objectstorage\..*$/i, '$1');
}

export function normalizeClusterId(value: string): string {
  return value.trim().replace(/^(?:https?:\/\/)?([^./]+)\.linodeobjects\.com.*$/i, '$1');
}

/** Every field cleaned the way it will be saved. */
export function normalizeDraft(draft: ConnectionDraft): ConnectionDraft {
  return {
    ...draft,
    bucket: normalizeBucket(draft.bucket),
    region: draft.region.trim(),
    accessKey: stripWhitespace(draft.accessKey),
    secretKey: stripWhitespace(draft.secretKey),
    accountId: normalizeAccountId(draft.type, draft.accountId),
    namespace: normalizeNamespace(draft.namespace),
    clusterId: normalizeClusterId(draft.clusterId),
    customEndpoint: normalizeEndpoint(draft.customEndpoint).host,
  };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const HOST_RE = /^(?:\[[0-9a-f:.]+\]|[a-z0-9_](?:[a-z0-9_.-]*[a-z0-9_])?)(?::\d{1,5})?(?:\/.*)?$/i;
const ID_RE = /^[a-z0-9-]+$/i;

export function validateBucket(bucket: string): string | undefined {
  if (!bucket) return 'Enter the bucket name.';
  if (bucket.includes('/')) return 'Enter only the bucket name, without a folder path.';
  if (!/^[a-z0-9._-]+$/i.test(bucket)) return 'Bucket names only use letters, numbers, dots, hyphens and underscores.';
  if (bucket.length < 3) return 'Bucket names have at least 3 characters.';
  if (bucket.length > 222) return 'This name is too long for a bucket.';
  return undefined;
}

/** Field errors for a normalised draft. Empty object = valid. */
export function validateDraft(draft: ConnectionDraft): FieldErrors {
  const req = getProviderRequirements(draft.type);
  const errors: FieldErrors = {};
  const bucket = validateBucket(draft.bucket);
  if (bucket) errors.bucket = bucket;
  if (req.region === 'pick' && !draft.region) errors.region = 'Choose a region.';
  if (req.region === 'optional-text' && draft.region && !ID_RE.test(draft.region)) {
    errors.region = 'A region only contains letters, numbers and hyphens, like us-east-1.';
  }
  if (req.customEndpoint) {
    if (!draft.customEndpoint) errors.endpoint = req.customEndpoint.required;
    else if (!HOST_RE.test(draft.customEndpoint)) {
      errors.endpoint = 'Enter a host name like minio.example.com, with a port if needed.';
    }
  }
  if (req.accountId) {
    if (!draft.accountId) errors.accountId = req.accountId.required;
    else if (!ID_RE.test(draft.accountId))
      errors.accountId = 'Only letters and numbers, without “https://” or a domain.';
  }
  if (req.namespace) {
    if (!draft.namespace) errors.namespace = req.namespace.required;
    else if (!ID_RE.test(draft.namespace)) errors.namespace = 'Only letters and numbers, without a domain.';
  }
  if (req.clusterId) {
    if (!draft.clusterId) errors.clusterId = req.clusterId.required;
    else if (!ID_RE.test(draft.clusterId)) errors.clusterId = 'Only letters, numbers and hyphens, like us-east-1.';
  }
  if (!draft.accessKey) errors.accessKey = 'Enter the access key.';
  if (!draft.secretKey) errors.secretKey = 'Enter the secret key.';
  return errors;
}

/** Order in which the form shows fields: the first error to focus. */
export const FIELD_ORDER: ConnectionField[] = [
  'endpoint',
  'accountId',
  'namespace',
  'region',
  'clusterId',
  'bucket',
  'accessKey',
  'secretKey',
];

export function firstInvalidField(errors: FieldErrors): ConnectionField | undefined {
  return FIELD_ORDER.find((f) => !!errors[f]);
}

// ---------------------------------------------------------------------------
// Building / reading stored connections
// ---------------------------------------------------------------------------

export function buildConnectionName(type: S3ProviderType, bucket: string): string {
  return `${getProviderConfig(type).name} - ${bucket}`;
}

export function endpointFor(draft: ConnectionDraft): string {
  return generateEndpoint(
    draft.type,
    draft.region,
    draft.accountId,
    draft.namespace,
    draft.clusterId,
    draft.customEndpoint
  );
}

/** The stored shape, identical to what the app has always saved. Pass a normalised draft. */
export function buildProvider(draft: ConnectionDraft, id: string): S3Provider {
  return {
    id,
    name: buildConnectionName(draft.type, draft.bucket),
    type: draft.type,
    endpoint: endpointFor(draft),
    accessKey: draft.accessKey,
    secretKey: draft.secretKey,
    region: draft.region || undefined,
    accountId: draft.accountId || undefined,
    namespace: draft.namespace || undefined,
    locationHint: draft.locationHint || undefined,
    clusterId: draft.clusterId || undefined,
    customEndpoint: draft.customEndpoint || undefined,
  };
}

/** The bucket the app opens for this connection (same parser as the file browser). */
export function getBucketName(provider: S3Provider): string {
  return extractBucketName(provider);
}

/** True when saving `draft` would change nothing in `provider`. */
export function isUnchanged(provider: S3Provider, draft: ConnectionDraft): boolean {
  const next = buildProvider(draft, provider.id);
  const keys: (keyof S3Provider)[] = [
    'name',
    'type',
    'endpoint',
    'accessKey',
    'secretKey',
    'region',
    'accountId',
    'namespace',
    'locationHint',
    'clusterId',
    'customEndpoint',
  ];
  return keys.every((k) => (provider[k] ?? undefined) === (next[k] ?? undefined));
}

/** Another saved connection to the same bucket, endpoint and access key. */
export function findDuplicate(
  providers: S3Provider[],
  candidate: S3Provider,
  ignoreId?: string
): S3Provider | undefined {
  const bucket = getBucketName(candidate);
  return providers.find(
    (p) =>
      p.id !== ignoreId &&
      p.endpoint === candidate.endpoint &&
      p.accessKey === candidate.accessKey &&
      getBucketName(p) === bucket
  );
}

function hostOf(endpoint: string): string {
  // Repeated schemes: some old connections were saved as "https://https://host".
  return endpoint.replace(/^(?:[a-z]+:\/\/)+/i, '').replace(/\/.*$/, '');
}

/** "eu-west-3 (Paris)" for listed regions, the raw value otherwise. */
export function regionLabel(type: S3ProviderType, region?: string): string | undefined {
  if (!region) return undefined;
  return getProviderConfig(type).regions.find((r) => r.value === region)?.label ?? region;
}

/** Where the bucket lives, in a few words: region, or host for custom endpoints. */
export function connectionLocation(provider: S3Provider): string | undefined {
  const req = getProviderRequirements(provider.type);
  if (req.customEndpoint) return hostOf(provider.endpoint) || provider.customEndpoint;
  if (req.region === 'fixed') return undefined;
  return regionLabel(provider.type, provider.region);
}

/** Row subtitle on the home list: "AWS · eu-west-3 (Paris)". */
export function connectionSubtitle(provider: S3Provider): string {
  const name = PROVIDER_CONFIGS[provider.type]?.name ?? provider.type;
  const where = connectionLocation(provider);
  return where ? `${name} · ${where}` : name;
}

/** Case-insensitive search over bucket, provider, region and endpoint. */
export function matchesQuery(provider: S3Provider, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    getBucketName(provider),
    provider.name,
    PROVIDER_CONFIGS[provider.type]?.name,
    PROVIDER_DESCRIPTIONS[provider.type],
    provider.region,
    regionLabel(provider.type, provider.region),
    provider.endpoint,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

// ---------------------------------------------------------------------------
// Connection test errors, in human terms
// ---------------------------------------------------------------------------

export interface ConnectionProblem {
  /** The field the problem points at (highlighted in the form), if any. */
  field?: ConnectionField;
  /** Short text shown under that field. */
  fieldMessage?: string;
  title: string;
  message: string;
  /** For a bucket that lives in another region, when the server says which. */
  suggestedRegion?: string;
  /** Raw error, for the "details" line. */
  details?: string;
}

interface ErrorLike {
  name?: string;
  Code?: string;
  code?: string;
  message?: string;
  Region?: string;
  $metadata?: { httpStatusCode?: number };
  $response?: { statusCode?: number; headers?: Record<string, string | undefined> };
}

/** What to check when the host can't be reached, named after the field that builds it. */
function hostNoun(field: ConnectionField | undefined): string {
  switch (field) {
    case 'endpoint':
      return 'address and port';
    case 'accountId':
      return 'account ID';
    case 'namespace':
      return 'namespace';
    case 'clusterId':
      return 'cluster ID';
    default:
      return 'region';
  }
}

export class ConnectionTimeoutError extends Error {
  constructor(seconds: number) {
    super(`No answer after ${seconds} seconds`);
    this.name = 'ConnectionTimeout';
  }
}

function suggestedRegionFrom(e: ErrorLike): string | undefined {
  const header = e.$response?.headers?.['x-amz-bucket-region'];
  if (header) return header;
  if (e.Region) return e.Region;
  const m = e.message?.match(/expecting '([a-z0-9-]+)'/i);
  return m ? m[1] : undefined;
}

/**
 * Turns a failed ListObjectsV2 (the connection test) into something people can act on.
 * `offline` comes from NetInfo: a network failure while offline says so.
 */
export function describeConnectionError(
  error: unknown,
  draft: ConnectionDraft,
  options: { offline?: boolean } = {}
): ConnectionProblem {
  const e: ErrorLike = (error && typeof error === 'object' ? error : { message: String(error) }) as ErrorLike;
  const code = e.name && e.name !== 'Error' ? e.name : (e.Code ?? e.code ?? '');
  const status = e.$metadata?.httpStatusCode ?? e.$response?.statusCode;
  const raw = [code, status ? `HTTP ${status}` : '', e.message].filter(Boolean).join(' · ');
  const req = getProviderRequirements(draft.type);
  const providerName = getProviderConfig(draft.type).name;
  const bucket = draft.bucket;
  const host = hostOf(endpointFor(draft));
  const where = regionLabel(draft.type, draft.region);

  // Which field decides the host name, if the host can't be reached.
  const hostField: ConnectionField | undefined = req.customEndpoint
    ? 'endpoint'
    : req.accountId
      ? 'accountId'
      : req.namespace
        ? 'namespace'
        : req.clusterId
          ? 'clusterId'
          : undefined;

  if (code === 'ConnectionTimeout') {
    return {
      field: hostField,
      fieldMessage: hostField ? 'No answer from this address.' : undefined,
      title: 'No answer from the server',
      message: `${host} didn't answer within ${e.message?.match(/\d+/)?.[0] ?? 20} seconds. Check the ${hostNoun(hostField)}, then try again.`,
      details: raw,
    };
  }

  const isNetwork =
    !status &&
    /network request failed|failed to fetch|networkerror|load failed|timed out|timeout|enotfound|econnrefused|could not connect|offline|internet connection/i.test(
      `${e.message ?? ''} ${code}`
    );
  if (isNetwork || (!status && code === 'TypeError')) {
    if (options.offline) {
      return {
        title: "You're offline",
        message: 'Connect to the internet, then try again. Nothing you typed is lost.',
        details: raw,
      };
    }
    return {
      field: hostField,
      fieldMessage: hostField ? "Couldn't reach this address." : undefined,
      title: "Couldn't reach the server",
      message: `No response from ${host}. Check the ${hostNoun(hostField)}, and your internet connection.`,
      details: raw,
    };
  }

  switch (code) {
    case 'NoSuchBucket':
      return {
        field: 'bucket',
        fieldMessage: 'No bucket with this name here.',
        title: 'Bucket not found',
        message: `${providerName} has no bucket named “${bucket}”${where ? ` in ${where}` : ''}. Check the spelling${
          req.region === 'pick' ? ' and the region' : ''
        }.`,
        details: raw,
      };
    case 'InvalidBucketName':
      return {
        field: 'bucket',
        fieldMessage: 'This name isn’t valid here.',
        title: 'Invalid bucket name',
        message: `${providerName} doesn't accept “${bucket}” as a bucket name. Check the spelling.`,
        details: raw,
      };
    case 'InvalidAccessKeyId':
      return {
        field: 'accessKey',
        fieldMessage: 'Not recognised.',
        title: 'Access key not recognised',
        message: `${providerName} doesn't know this access key. Copy it again from your provider's console.`,
        details: raw,
      };
    case 'SignatureDoesNotMatch':
      return {
        field: 'secretKey',
        fieldMessage: "Doesn't match the access key.",
        title: 'Wrong secret key',
        message: "The secret key doesn't match the access key. Copy it again, with no extra characters.",
        details: raw,
      };
    case 'PermanentRedirect':
    case 'AuthorizationHeaderMalformed':
    case 'IllegalLocationConstraintException':
    case 'IncorrectEndpoint': {
      const suggestedRegion = suggestedRegionFrom(e);
      const known = suggestedRegion ? regionLabel(draft.type, suggestedRegion) : undefined;
      return {
        field: req.region === 'pick' ? 'region' : hostField,
        fieldMessage: 'The bucket is in another region.',
        title: 'Wrong region',
        message: known
          ? `“${bucket}” is in ${known}, not ${where ?? 'this region'}.`
          : `“${bucket}” exists, but in another region. Choose the region shown in your provider's console.`,
        suggestedRegion,
        details: raw,
      };
    }
    case 'AccessDenied':
    case 'AllAccessDisabled':
    case 'Forbidden':
    case 'Unauthorized':
      return {
        title: 'Access denied',
        message: `The server refused access to “${bucket}”. Check the access key and the secret key, and that they're allowed to read this bucket.`,
        details: raw,
      };
  }

  if (status === 404 || code === 'NotFound') {
    return {
      field: 'bucket',
      fieldMessage: 'No bucket with this name here.',
      title: 'Bucket not found',
      message: `Nothing named “${bucket}” at ${host}. Check the bucket name${req.region === 'pick' ? ' and the region' : ''}.`,
      details: raw,
    };
  }
  if (status === 301 || status === 307) {
    return {
      field: req.region === 'pick' ? 'region' : hostField,
      fieldMessage: 'The bucket is in another region.',
      title: 'Wrong region',
      message: `“${bucket}” exists, but in another region. Choose the region shown in your provider's console.`,
      suggestedRegion: suggestedRegionFrom(e),
      details: raw,
    };
  }
  if (status === 401 || status === 403) {
    return {
      title: 'Access denied',
      message:
        'The server refused these keys. Check the access key and the secret key, and that they can read this bucket.',
      details: raw,
    };
  }
  if (/deserializ|unexpected token|xml|parse/i.test(`${code} ${e.message ?? ''}`)) {
    return {
      field: hostField,
      fieldMessage: hostField ? 'Not an S3 server?' : undefined,
      title: 'Unexpected answer',
      message: `${host} answered, but not like an S3 storage server. Check the ${hostNoun(hostField)}.`,
      details: raw,
    };
  }
  if (status && status >= 500) {
    return {
      title: `${providerName} is having trouble`,
      message: 'The server had an error. Wait a moment and try again.',
      details: raw,
    };
  }
  return {
    title: "Couldn't connect",
    message: e.message
      ? `The server said: ${e.message}`
      : 'Something went wrong while testing the connection. Try again.',
    details: raw,
  };
}

/** Rejects with ConnectionTimeoutError when `promise` takes longer than `ms`. */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new ConnectionTimeoutError(Math.round(ms / 1000))), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}
