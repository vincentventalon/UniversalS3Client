import type { Provider } from '../providers';

export const scaleway: Provider = {
  slug: 'scaleway',
  name: 'Scaleway Object Storage',
  short: 'Scaleway',
  appName: 'Scaleway',
  tagline: 'A French cloud’s object storage, with one of the most complete S3 APIs in Europe.',
  metaDescription:
    'Free, open-source Scaleway Object Storage client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: IAM API key, regions.',
  overview: [
    'Scaleway Object Storage is served at <code>https://s3.&lt;region&gt;.scw.cloud</code>, from Paris, Amsterdam and Warsaw. Its S3 API is unusually complete for a European provider: versioning, lifecycle rules, object lock, bucket policies, tagging and static websites are all there, along with a Glacier class for archives.',
    'There is no separate S3 credential. An <strong>IAM API key</strong> is the access key and secret key of any S3 client, and what it may do is decided by the IAM policies of the user or application that owns it. Each key also has a preferred Project, the one whose buckets it sees.',
  ],
  endpoint: 'https://s3.{region}.scw.cloud',
  signingRegion: 'The region code: fr-par, nl-ams or pl-waw',
  regions:
    'Paris (fr-par), Amsterdam (nl-ams) and Warsaw (pl-waw). Scaleway’s tool documentation also lists Milan (it-mil).',
  appRegions:
    'The region list has fr-par, nl-ams and pl-waw. For a bucket in Milan, choose <strong>MinIO</strong> (the app’s generic S3 entry), enter <code>s3.it-mil.scw.cloud</code> as the server and <code>it-mil</code> as the region.',
  storage: 'About €0.016 per GB-month (Standard, Multi-AZ), about half that in One Zone',
  egress: '75 GB per month free, then €0.01 per GB',
  pricing: [
    { label: 'classes', value: 'Standard Multi-AZ, One Zone - Infrequent Access, and Glacier for archives' },
    { label: 'free trial', value: '750 GB for 90 days, under conditions' },
  ],
  pricingUrl: 'https://www.scaleway.com/en/pricing/storage/',
  highlights: [
    'Data in Paris, Amsterdam or Warsaw',
    'A complete S3 API: versioning, lock, policies',
    'A Glacier class for archives',
  ],
  consoleUrl: 'https://console.scaleway.com/iam/api-keys',
  consoleName: 'Scaleway console',
  keySteps: [
    'In the Scaleway console, open <strong>IAM</strong> (from the Organization menu), then the <strong>API keys</strong> tab.',
    'Click <strong>Generate API key</strong>. Choose who carries the key: yourself, or better, an IAM application made for the app.',
    'When asked whether the key will be used for Object Storage, say yes and select the <strong>preferred Project</strong>, the one that holds your bucket.',
    'Copy the access key and the secret key. The secret key is shown once.',
  ],
  keyScope:
    'The key can do what its bearer’s IAM policy allows. For the app, create an IAM application with a policy that grants ObjectStorageFullAccess (or ObjectStorageReadOnly) on one Project, and generate the key for that application. A bucket policy can narrow access to a single bucket.',
  connect: [
    { label: 'Provider', value: 'Scaleway' },
    { label: 'Region', value: 'The bucket’s region: fr-par (Paris), nl-ams (Amsterdam) or pl-waw (Warsaw)' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The access key of the IAM API key (starts with SCW)' },
    { label: 'Secret key', value: 'The secret key' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=SCW...
export AWS_SECRET_ACCESS_KEY=<secret key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://s3.fr-par.scw.cloud \\
  --region fr-par`,
  compat: [
    { feature: 'Versioning', support: 'yes', note: 'Per bucket.' },
    { feature: 'Lifecycle rules', support: 'yes', note: 'Expiry and transition to Glacier.' },
    { feature: 'Object Lock', support: 'yes', note: 'On versioned buckets.' },
    { feature: 'Presigned URLs', support: 'yes', note: 'For downloads and uploads.' },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of 5 MB to 5 GB, but 1,000 parts at most (AWS allows 10,000). Objects up to 5 TB.',
    },
    { feature: 'Bucket policies', support: 'yes', note: 'AWS policy syntax, with Scaleway principals.' },
    { feature: 'ACLs', support: 'yes', note: 'Per bucket and per object.' },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    { feature: 'Server-side encryption', support: 'yes', note: 'SSE-C, and encryption with Scaleway-managed keys.' },
    { feature: 'Bucket notifications', support: 'no', note: 'Listed as in development.' },
  ],
  quirks: [
    'An API key sees the buckets of its <strong>preferred Project</strong> only. If your bucket is in another Project, change the key’s preferred Project in the console, or use <code>ACCESS_KEY@PROJECT_ID</code> as the access key.',
    'A multipart upload is capped at <strong>1,000 parts</strong>, ten times fewer than on AWS. Tools that cut big files into small parts hit that ceiling: raise the part size for multi-gigabyte files.',
    'Objects in the Glacier class must be restored before they can be read. From the app they show up in the listing but won’t open until restored.',
    'Scaleway accepts the checksums recent AWS SDKs send by default (CRC32, CRC32C, CRC64NVME, SHA-1, SHA-256).',
  ],
  fixes: [
    {
      problem: 'Bucket not found, though the name is right',
      fix: 'The API key’s preferred Project is not the bucket’s Project. Edit the key in <strong>IAM → API keys</strong>, or type the access key as <code>SCWXXXXXXXXXXXXXXXXX@project-id</code>.',
    },
    {
      problem: 'Access denied',
      fix: 'The IAM policy of the key’s bearer has no Object Storage permission set on that Project, or a bucket policy excludes it. Remember that a bucket policy, once present, denies everything it does not explicitly allow.',
    },
    {
      problem: 'Wrong region',
      fix: 'Buckets are regional: a bucket in <code>nl-ams</code> does not exist at <code>s3.fr-par.scw.cloud</code>. The region is shown in the bucket list of the console.',
    },
    {
      problem: 'A file won’t open',
      fix: 'It is probably in the Glacier class. Restore it from the console first; restored objects become readable after the restore completes.',
    },
  ],
  faq: [
    {
      q: 'Is there a Scaleway Object Storage app for iPhone?',
      a: 'Universal S3 Client opens Scaleway buckets from iPhone, iPad and Mac over the S3 API: it browses, uploads, previews, renames, deletes and shares presigned links. It is free and open source.',
    },
    {
      q: 'Which credentials work with Scaleway’s S3 API?',
      a: 'A Scaleway IAM API key: its access key and secret key are the S3 credentials. There is no separate S3 key type. The key works on the buckets of its preferred Project.',
    },
    {
      q: 'Why can’t my key see my bucket?',
      a: 'Most often because the bucket belongs to another Project than the key’s preferred Project. Change the preferred Project of the key, or write the access key as ACCESS_KEY@PROJECT_ID to target the right Project.',
    },
    {
      q: 'Can I restrict a Scaleway key to Object Storage only?',
      a: 'Yes. Attach the key to an IAM application whose policy only grants Object Storage permission sets (full access or read-only) on one Project. The app needs nothing else.',
    },
    {
      q: 'Why choose a European provider such as Scaleway?',
      a: 'The data stays in Paris, Amsterdam or Warsaw, with a French company under EU law, a frequent requirement for public-sector and GDPR-sensitive projects. Its S3 API is also more complete than most alternatives in the EU.',
    },
    {
      q: 'Does the app see what I store on Scaleway?',
      a: 'No one but you does. The app has no server, no account and no analytics: it sends signed requests from your device to Scaleway’s endpoint, and keeps your keys in the iOS Keychain.',
    },
  ],
  related: ['hetzner', 'cloudflare-r2', 'aws-s3'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'Supported S3 API features',
      url: 'https://www.scaleway.com/en/docs/object-storage/api-clients/s3-api-support/',
    },
    {
      label: 'Using an API key with Object Storage',
      url: 'https://www.scaleway.com/en/docs/iam/api-cli/using-api-key-object-storage/',
    },
    { label: 'Storage pricing', url: 'https://www.scaleway.com/en/pricing/storage/' },
  ],
  group: 'independent',
};
