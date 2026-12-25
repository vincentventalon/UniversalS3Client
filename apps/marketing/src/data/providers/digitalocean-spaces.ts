import type { Provider } from '../providers';

export const digitaloceanSpaces: Provider = {
  slug: 'digitalocean-spaces',
  name: 'DigitalOcean Spaces',
  short: 'Spaces',
  appName: 'DigitalOcean',
  tagline: 'Object storage with a built-in CDN, for a flat $5 a month.',
  metaDescription:
    'Free, open-source DigitalOcean Spaces client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: access keys and regions.',
  overview: [
    'Spaces is DigitalOcean’s S3-compatible object storage. A bucket (DigitalOcean also calls it a Space) lives in one region and is reached at <code>https://&lt;region&gt;.digitaloceanspaces.com</code>. The subscription is a flat $5 a month that covers 250 GiB of storage and 1 TiB of outbound transfer, CDN included.',
    'S3 clients authenticate with a <strong>Spaces access key</strong>, which has nothing to do with the personal access tokens used for Droplets and the DigitalOcean API. Keys can now be limited to chosen buckets, read-only or read-write.',
  ],
  endpoint: 'https://{region}.digitaloceanspaces.com',
  signingRegion: 'us-east-1 in DigitalOcean’s SDK examples; the region slug is also accepted',
  regions:
    '13 regions: nyc3, sfo2, sfo3, atl1, ric1, mkc1 and tor1 in North America, ams3, lon1 and fra1 in Europe, sgp1, blr1 and syd1 in Asia-Pacific',
  appRegions:
    'The region list has nyc3, ams3, sgp1, fra1 and sfo3. For a bucket elsewhere (lon1, tor1, syd1…), choose <strong>MinIO</strong> (the app’s generic S3 entry) and enter <code>&lt;region&gt;.digitaloceanspaces.com</code> as the server.',
  storage: '$5 per month, 250 GiB included, then $0.02 per GiB',
  egress: '1,024 GiB per month included, then $0.01 per GiB',
  pricing: [
    { label: 'CDN', value: 'Included in the subscription' },
    {
      label: 'cold storage',
      value: '$0.007 per GiB-month, $0.01 per GiB retrieved, 30-day minimum, in every region except blr1',
    },
    { label: 'minimums', value: 'The $5 subscription. Standard objects under 4 KiB are billed as 4 KiB.' },
  ],
  pricingUrl: 'https://docs.digitalocean.com/products/spaces/details/pricing/',
  highlights: ['A CDN in front of every bucket', 'One predictable monthly fee', '13 regions'],
  consoleUrl: 'https://cloud.digitalocean.com/spaces',
  consoleName: 'DigitalOcean control panel',
  keySteps: [
    'In the control panel, open <strong>Spaces Object Storage</strong>, then the <strong>Access Keys</strong> tab.',
    'Click <strong>Create Access Key</strong>.',
    'Choose <strong>Limited access</strong> and give the key Read/Write/Delete on the bucket the app will open (or <strong>Full access</strong> for all buckets).',
    'Copy the access key ID and the secret key. The secret is shown once.',
  ],
  keyScope:
    'A limited key lists the buckets it may touch, each with Read or Read/Write/Delete. Read is enough to browse, preview and share; uploads, renames and deletes need Read/Write/Delete. Limited keys and bucket policies don’t mix: use one or the other on a bucket.',
  connect: [
    { label: 'Provider', value: 'DigitalOcean' },
    { label: 'Region', value: 'The bucket’s region: nyc3, ams3, sgp1, fra1 or sfo3' },
    { label: 'Bucket', value: 'The name of the Space' },
    { label: 'Access key', value: 'The access key ID of the Spaces key' },
    { label: 'Secret key', value: 'The secret key' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key id>
export AWS_SECRET_ACCESS_KEY=<secret key>
aws s3 ls s3://my-space \\
  --endpoint-url https://fra1.digitaloceanspaces.com \\
  --region us-east-1`,
  compat: [
    { feature: 'Versioning', support: 'partial', note: 'Through the API only, not in the control panel.' },
    {
      feature: 'Lifecycle rules',
      support: 'partial',
      note: 'Expiry and cleanup of unfinished multipart uploads. No tag-based rules.',
    },
    { feature: 'Presigned URLs', support: 'yes', note: 'For downloads and uploads.' },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of 5 MiB to 5 GB, up to 10,000 parts, objects up to 5 TB. Unfinished uploads are deleted after 30 days.',
    },
    { feature: 'Bucket policies', support: 'partial', note: 'Through the API only, and not with limited keys.' },
    { feature: 'ACLs', support: 'yes', note: 'Private or public-read, per object.' },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    {
      feature: 'Server-side encryption',
      support: 'partial',
      note: 'SSE-C only (your own key). No bucket-level setting.',
    },
    { feature: 'Cross-region copy', support: 'no', note: 'A copy stays within one region.' },
  ],
  quirks: [
    'A <strong>personal access token</strong> (the one for Droplets and the DigitalOcean API) is not an S3 credential. The S3 API only accepts Spaces access keys.',
    'The CDN endpoint (<code>…cdn.digitaloceanspaces.com</code>) is for reading public files. An S3 client connects to the plain region endpoint.',
    'A presigned link made by an S3 client points at the region endpoint, not at the CDN or at a custom domain.',
    'A new bucket accepts about 800 operations per second, and an account holds 100 buckets and 200 access keys by default.',
  ],
  fixes: [
    {
      problem: 'Access key not recognised',
      fix: 'A personal access token (it starts with <code>dop_v1_</code>) was pasted instead of a Spaces key. Create the key in <strong>Spaces Object Storage → Access Keys</strong>.',
    },
    {
      problem: 'Access denied with a limited key',
      fix: 'The key doesn’t include this bucket, or has Read only and you are uploading. Edit the key’s bucket list in the Access Keys tab.',
    },
    {
      problem: 'Bucket not found',
      fix: 'The Space is in another region. The region appears in the origin endpoint shown in the bucket’s Settings: <code>name.&lt;region&gt;.digitaloceanspaces.com</code>.',
    },
    {
      problem: 'My region is not in the list',
      fix: 'Choose the generic MinIO entry and enter <code>&lt;region&gt;.digitaloceanspaces.com</code> (for example <code>lon1.digitaloceanspaces.com</code>) as the server.',
    },
  ],
  faq: [
    {
      q: 'Can I manage DigitalOcean Spaces from my iPhone?',
      a: 'Yes. Universal S3 Client is a free app for iPhone, iPad and Mac that opens a Space, uploads files, renames, copies and deletes them, previews JSON, YAML, CSV, text and images, and shares presigned links.',
    },
    {
      q: 'Which keys do I need for Spaces?',
      a: 'A Spaces access key, created under Spaces Object Storage → Access Keys in the control panel. Personal access tokens, used for Droplets and the API, do not work with the S3-compatible endpoint.',
    },
    {
      q: 'Which Spaces regions does the app support?',
      a: 'The DigitalOcean entry offers nyc3, ams3, sgp1, fra1 and sfo3. Spaces in the other regions, such as lon1, tor1 or syd1, connect through the generic entry of the provider list, with <region>.digitaloceanspaces.com as the server.',
    },
    {
      q: 'Can I give the app access to a single Space?',
      a: 'Yes. Create a limited access key and add only that bucket, with Read/Write/Delete. The app opens one bucket per connection and never asks for the list of all your Spaces.',
    },
    {
      q: 'Do share links from the app go through the Spaces CDN?',
      a: 'No. A presigned link is signed for the region endpoint, <region>.digitaloceanspaces.com, and is served from there. The CDN is meant for public files.',
    },
    {
      q: 'How much does DigitalOcean Spaces cost?',
      a: 'In December 2026, $5 per month for 250 GiB of storage and 1 TiB of outbound transfer, CDN included. Extra storage costs $0.02 per GiB and extra transfer $0.01 per GiB.',
    },
  ],
  related: ['vultr', 'linode', 'cloudflare-r2'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'Spaces S3 compatibility',
      url: 'https://docs.digitalocean.com/products/spaces/reference/s3-compatibility/',
    },
    {
      label: 'Manage access keys',
      url: 'https://docs.digitalocean.com/products/spaces/how-to/manage-access/',
    },
    { label: 'Spaces pricing', url: 'https://docs.digitalocean.com/products/spaces/details/pricing/' },
  ],
  group: 'independent',
};
