import type { Provider } from '../providers';

export const googleCloudStorage: Provider = {
  slug: 'google-cloud-storage',
  name: 'Google Cloud Storage',
  short: 'GCS',
  appName: 'Google Cloud Storage',
  tagline: 'Google’s object storage, reachable by S3 clients through its interoperability API.',
  metaDescription:
    'Free, open-source Google Cloud Storage client for iPhone, iPad and Mac, over the S3-compatible XML API. Setup guide: HMAC keys, interoperability, endpoint.',
  overview: [
    'Google Cloud Storage has its own JSON API, and next to it an XML API that understands S3 requests. Google calls this <strong>interoperability</strong>. An S3 client points at <code>https://storage.googleapis.com</code>, one endpoint for every bucket whatever its location, and signs with an <strong>HMAC key</strong> instead of the usual service-account JSON file.',
    'That is all it takes to browse a GCS bucket from an S3 tool. The S3 view is a subset of what GCS offers: listing, uploads, multipart, copies, deletes and signed URLs behave as on S3, while bucket configuration (lifecycle, CORS, IAM) keeps Google’s own formats and belongs in the Cloud console.',
  ],
  endpoint: 'https://storage.googleapis.com',
  signingRegion: 'Any string is accepted. Google’s samples use “auto”.',
  regions:
    '43 regions, plus the US, EU and ASIA multi-regions and dual-regions. The endpoint is the same for all of them.',
  appRegions:
    'The app asks for a region because the S3 signature contains one, but Google accepts any value: pick the bucket’s location, or the closest entry if yours is missing. It doesn’t change the endpoint.',
  storage: '$0.020 per GiB-month (Standard, us-central1)',
  egress: 'From $0.12 per GiB to the internet (first 10 TiB), more from some regions',
  pricing: [
    { label: 'requests', value: 'Class A $0.005 per 1,000 · Class B $0.0004 per 1,000' },
    {
      label: 'minimums',
      value: 'None on Standard. Nearline, Coldline and Archive have minimum storage durations.',
    },
    {
      label: 'free allowance',
      value:
        'Always Free in us-west1, us-central1 and us-east1: 5 GB-months of Standard storage, 5,000 Class A and 50,000 Class B operations, 100 GB of egress from North America',
    },
  ],
  pricingUrl: 'https://cloud.google.com/storage/pricing',
  highlights: [
    'One endpoint for every location',
    'Storage classes from Standard to Archive',
    'Multi-region and dual-region buckets',
  ],
  consoleUrl: 'https://console.cloud.google.com/storage/settings;tab=interoperability',
  consoleName: 'Google Cloud console',
  keySteps: [
    'In the Google Cloud console, open <strong>Cloud Storage</strong> → <strong>Settings</strong>, then the <strong>Interoperability</strong> tab.',
    'Under service account HMAC, click <strong>Create a key for a service account</strong>, select the service account, then <strong>Create key</strong>.',
    'Copy the access ID and the secret. The secret is shown only at creation.',
    'Make sure that service account has a role on the bucket: <strong>Storage Object Admin</strong> for read and write, <strong>Storage Object Viewer</strong> for read-only.',
  ],
  keyScope:
    'An HMAC key carries the permissions of its service account, nothing more. Create a service account for the app and grant it a Storage role on the one bucket it should open, from the bucket’s Permissions tab. A service account can hold up to 10 HMAC keys.',
  connect: [
    { label: 'Provider', value: 'Google Cloud Storage' },
    { label: 'Region', value: 'The bucket’s location (any value is accepted by Google)' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The HMAC access ID (starts with GOOG)' },
    { label: 'Secret key', value: 'The HMAC secret' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=GOOG...
export AWS_SECRET_ACCESS_KEY=<hmac secret>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://storage.googleapis.com \\
  --region auto`,
  compat: [
    {
      feature: 'Listing, upload, copy, delete',
      support: 'yes',
      note: 'Both ListObjects versions, and bulk delete.',
    },
    { feature: 'Presigned URLs', support: 'yes', note: 'V4 signed URLs, up to 7 days.' },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of 5 MiB to 5 GiB, up to 10,000 parts, objects up to 5 TiB.',
    },
    {
      feature: 'Versioning',
      support: 'partial',
      note: 'Exists, with Google’s own semantics (generations). Configure it in the Cloud console.',
    },
    {
      feature: 'Lifecycle rules',
      support: 'partial',
      note: 'Exists, in Google’s format, not the S3 one.',
    },
    { feature: 'CORS', support: 'partial', note: 'Google’s own XML schema, not the S3 one.' },
    { feature: 'Bucket policies', support: 'no', note: 'Access is managed with IAM roles.' },
    { feature: 'ACLs', support: 'yes', note: 'Unless the bucket uses uniform bucket-level access.' },
    {
      feature: 'Server-side encryption',
      support: 'partial',
      note: 'Always encrypted at rest. Customer-supplied keys use Google’s headers, not the S3 SSE ones.',
    },
  ],
  quirks: [
    'S3 access uses <strong>HMAC keys</strong>. Service-account JSON files and OAuth tokens, which every other Google tool uses, do not work in an S3 client.',
    'The endpoint is always <code>storage.googleapis.com</code>. There is no regional endpoint to guess: Google routes the request to the bucket’s location.',
    'Google allows about one write per second to the same object name. Repeatedly overwriting one file faster than that returns an error.',
    'S3 tools that list or create buckets need a default project, set on the Interoperability tab. The app does neither, so it works without one.',
  ],
  fixes: [
    {
      problem: 'Access denied',
      fix: 'The service account behind the HMAC key has no role on this bucket. Grant it <strong>Storage Object Admin</strong> (or Viewer) on the bucket’s Permissions tab, and wait a minute for IAM to propagate.',
    },
    {
      problem: 'Access key not recognised',
      fix: 'An HMAC access ID starts with <code>GOOG</code>. If you pasted a service-account e-mail, a key ID from a JSON file or an API key, that is not it. Also check the key is Active on the Interoperability tab.',
    },
    {
      problem: 'Wrong secret key',
      fix: 'The secret is shown once, at creation. If it is lost, create a new HMAC key and deactivate the old one.',
    },
    {
      problem: 'Uploads fail from a recent AWS SDK or CLI',
      fix: 'Recent AWS tools add checksum trailers that some S3-compatible services reject. Set <code>request_checksum_calculation = when_required</code> if you see <code>SignatureDoesNotMatch</code> on uploads. The app is not affected.',
    },
  ],
  faq: [
    {
      q: 'Does Google Cloud Storage work with S3 clients?',
      a: 'Yes, through its XML interoperability API. Create an HMAC key in Cloud Storage → Settings → Interoperability and an S3 client, including Universal S3 Client on iPhone, iPad and Mac, can list a bucket, upload, copy, delete and sign download links.',
    },
    {
      q: 'Do I need a service-account JSON file?',
      a: 'No. The S3-compatible path uses HMAC keys: an access ID and a secret, like AWS access keys. You create them on the Interoperability tab, ideally for a service account rather than your own user.',
    },
    {
      q: 'Which endpoint and region do I use for GCS?',
      a: 'The endpoint is always https://storage.googleapis.com, whatever the bucket’s location. The region in the signature can be any string; Google’s own samples use “auto”.',
    },
    {
      q: 'Which role does the service account need?',
      a: 'Storage Object Admin on the bucket for full use of the app (browse, upload, rename, delete), or Storage Object Viewer for read-only browsing and share links. No project-level role is required.',
    },
    {
      q: 'Can I preview files stored in GCS from my phone?',
      a: 'Yes. The app previews images, and opens JSON, YAML, CSV and text files in place. Files up to 1 MB can be edited and saved back to the bucket.',
    },
    {
      q: 'Are GCS signed URLs the same as S3 presigned URLs?',
      a: 'They serve the same purpose and an S3 client produces them the same way, signing with the HMAC key. Google accepts links valid for up to 7 days; the app offers 1 hour, 1 day and 7 days.',
    },
  ],
  related: ['aws-s3', 'oracle-cloud', 'cloudflare-r2'],
  guides: ['s3-presigned-urls', 's3-connection-errors', 's3-best-practices'],
  docs: [
    {
      label: 'Migrating from Amazon S3 (interoperability)',
      url: 'https://cloud.google.com/storage/docs/aws-simple-migration',
    },
    {
      label: 'Managing HMAC keys',
      url: 'https://cloud.google.com/storage/docs/authentication/managing-hmackeys',
    },
    { label: 'Cloud Storage pricing', url: 'https://cloud.google.com/storage/pricing' },
  ],
  group: 'hyperscaler',
};
