import type { Provider } from '../providers';

export const hetzner: Provider = {
  slug: 'hetzner',
  name: 'Hetzner Object Storage',
  short: 'Hetzner',
  appName: 'Hetzner',
  tagline: 'S3-compatible storage in German and Finnish data centres, at Hetzner prices.',
  metaDescription:
    'Free, open-source Hetzner Object Storage client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: S3 credentials, locations.',
  overview: [
    'Hetzner Object Storage is the S3-compatible service of Hetzner Cloud. Buckets live in one of three locations (Falkenstein, Nuremberg, Helsinki) and are reached at <code>https://&lt;location&gt;.your-objectstorage.com</code>. The location code doubles as the region S3 clients sign with.',
    'Credentials belong to a Hetzner Cloud project, and every S3 key of a project can read and write all of its buckets. Pricing is a flat monthly fee that includes a terabyte of storage and a terabyte of traffic, which makes it one of the cheapest places in the EU to keep a few hundred gigabytes.',
  ],
  endpoint: 'https://{location}.your-objectstorage.com',
  signingRegion: 'The location code: fsn1, nbg1 or hel1',
  regions: '3 locations: Falkenstein (fsn1) and Nuremberg (nbg1) in Germany, Helsinki (hel1) in Finland',
  appRegions: 'All three locations are in the region list.',
  storage: '€6.49 per month (excl. VAT), 1 TB of storage included',
  egress: '1 TB per month included, then €1.00 per TB',
  pricing: [
    { label: 'beyond 1 TB', value: '€0.0087 per TB-hour of extra storage, about €6.35 per TB-month' },
    { label: 'requests', value: 'S3 operations and incoming traffic are free' },
    {
      label: 'minimums',
      value:
        'The base fee is billed for every hour in which the project has at least one bucket, even an empty one. Objects under 64 kB are billed as 64 kB.',
    },
  ],
  pricingUrl: 'https://www.hetzner.com/storage/object-storage/',
  highlights: [
    'EU data centres, EU company',
    'A flat fee that includes 1 TB and 1 TB of traffic',
    'No request charges',
  ],
  consoleUrl: 'https://console.hetzner.com/',
  consoleName: 'Hetzner Console',
  keySteps: [
    'Open the Hetzner Console and select the project that holds your buckets.',
    'Go to <strong>Security</strong> → <strong>S3 Credentials</strong> and click <strong>Generate credentials</strong>.',
    'Copy the access key and the secret key. The secret key is shown once.',
    'Check the location of your bucket (fsn1, nbg1 or hel1) in <strong>Object Storage</strong>.',
  ],
  keyScope:
    'There is no per-bucket or read-only key: each S3 credential has read and write access to every bucket of its project. To narrow that down, write a bucket policy, or keep the bucket in a project of its own and generate the key there.',
  connect: [
    { label: 'Provider', value: 'Hetzner' },
    { label: 'Region', value: 'The bucket’s location: Falkenstein (fsn1), Nuremberg (nbg1) or Helsinki (hel1)' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The access key of the S3 credential' },
    { label: 'Secret key', value: 'The secret key of the S3 credential' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key>
export AWS_SECRET_ACCESS_KEY=<secret key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://fsn1.your-objectstorage.com \\
  --region fsn1`,
  compat: [
    { feature: 'Versioning', support: 'yes', note: 'Per bucket.' },
    {
      feature: 'Lifecycle rules',
      support: 'yes',
      note: 'Expiry rules; for old versions only the NoncurrentDays form.',
    },
    { feature: 'Object Lock', support: 'partial', note: 'Only on buckets created with it.' },
    { feature: 'Presigned URLs', support: 'yes', note: 'For private buckets.' },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts up to 5 GB, up to 10,000 parts, objects up to 5 TB.',
    },
    {
      feature: 'Copy',
      support: 'partial',
      note: 'CopyObject works inside one bucket, not from a bucket to another.',
    },
    { feature: 'Bucket policies', support: 'yes', note: 'The only way to restrict a key.' },
    { feature: 'Server-side encryption', support: 'partial', note: 'SSE-C only (your own key).' },
    { feature: 'Static website, replication, tagging', support: 'no', note: 'Not available.' },
  ],
  quirks: [
    'AWS SDK releases since early 2025 add checksum headers to uploads by default, and uploads to Hetzner have failed with them. The app ships an SDK version that is tested against Hetzner, so uploads work as they are.',
    'A bucket answers on the endpoint of its own location only: a bucket in Helsinki is not visible at <code>fsn1.your-objectstorage.com</code>.',
    'Limits to know: 750 requests per second and 256 connections per source IP, 50 million objects and 100 TB per bucket.',
    'Hetzner is retiring TLS 1.2 in favour of TLS 1.3. iOS 15 and later, which the app requires, support it.',
  ],
  fixes: [
    {
      problem: 'Bucket not found',
      fix: 'The bucket exists in another location. Hetzner shows the location (fsn1, nbg1, hel1) next to each bucket in the console: pick the same one.',
    },
    {
      problem: 'Access key not recognised',
      fix: 'The S3 credential belongs to another project. Keys are per project: generate one in the project that contains the bucket.',
    },
    {
      problem: 'Uploads fail from another tool but work in the app',
      fix: 'That tool sends the newer checksum headers. In the AWS CLI and SDKs, set <code>request_checksum_calculation = when_required</code> (or the <code>AWS_REQUEST_CHECKSUM_CALCULATION</code> variable).',
    },
    {
      problem: 'Copying a file to another bucket fails',
      fix: 'Hetzner only supports server-side copies inside a single bucket. Download the file and upload it to the other bucket.',
    },
  ],
  faq: [
    {
      q: 'Does Universal S3 Client work with Hetzner Object Storage?',
      a: 'Yes. Hetzner has its own entry in the provider list. Pick the location of your bucket (fsn1, nbg1 or hel1), enter the bucket name and the S3 credentials of its project, and the app builds the endpoint.',
    },
    {
      q: 'Is there a Hetzner Object Storage app for iPhone?',
      a: 'Universal S3 Client is a free app for iPhone, iPad and Mac that opens Hetzner buckets: it browses folders, uploads with progress, previews JSON, YAML, CSV and text files, and shares presigned links.',
    },
    {
      q: 'Why do some S3 tools fail to upload to Hetzner?',
      a: 'Since early 2025 the AWS SDKs and CLI add a checksum to every upload by default, and uploads to Hetzner have failed with it. The app uses an SDK version tested against Hetzner; in other tools, set request_checksum_calculation to when_required.',
    },
    {
      q: 'Can I create a read-only key for one Hetzner bucket?',
      a: 'Not directly. Every S3 credential of a project can read and write all of its buckets. To restrict access, add a bucket policy, or place the bucket in a separate project with its own credentials.',
    },
    {
      q: 'How much does Hetzner Object Storage cost?',
      a: 'In December 2026, €6.49 per month excluding VAT, which includes 1 TB of storage and 1 TB of outgoing traffic. Beyond that, storage costs about €6.35 per extra TB-month and traffic €1 per TB. Requests are free.',
    },
    {
      q: 'Is Hetzner Object Storage a good fit for GDPR-sensitive data?',
      a: 'The data stays in Germany or Finland, with a German company, which is why it is a common choice for EU projects. Compliance still depends on your own setup: access control, encryption and a data processing agreement.',
    },
  ],
  related: ['scaleway', 'cloudflare-r2', 'backblaze-b2'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'Supported S3 actions',
      url: 'https://docs.hetzner.com/storage/object-storage/supported-actions',
    },
    {
      label: 'Generating S3 keys',
      url: 'https://docs.hetzner.com/storage/object-storage/getting-started/generating-s3-keys',
    },
    { label: 'Object Storage pricing', url: 'https://www.hetzner.com/storage/object-storage/' },
  ],
  group: 'independent',
};
