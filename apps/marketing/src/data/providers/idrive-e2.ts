import type { Provider } from '../providers';

export const idriveE2: Provider = {
  slug: 'idrive-e2',
  name: 'IDrive e2',
  short: 'e2',
  appName: 'iDrive e2',
  tagline: 'S3-compatible storage from IDrive, priced per terabyte with free egress up to three times what you store.',
  metaDescription:
    'Free, open-source IDrive e2 client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: region endpoint and access keys.',
  overview: [
    'IDrive e2 is the object storage of the backup company IDrive: S3-compatible, sold per terabyte, with about twenty regions in the US, Canada, Europe and Asia. You enable the regions you want in the dashboard, and each one comes with its own endpoint.',
    'That endpoint is the thing to get right. IDrive’s documentation says each account has its own endpoints, displayed in the dashboard next to the enabled regions, so copy yours rather than building one from a pattern. Access keys are created per region too.',
  ],
  endpoint: 'https://{your-e2-endpoint}',
  signingRegion: 'Optional in the app; the endpoint identifies the region',
  regions:
    'About 20 regions: nine in the US (Oregon, Los Angeles, San Jose, Phoenix, Chicago, Dallas, Virginia, Miami…), Montreal, seven in Europe (Ireland, London, Paris, Frankfurt, Milan) and three in Asia (Singapore, Tokyo)',
  appRegions:
    'There is no region list: the iDrive e2 entry asks for the <strong>Endpoint</strong> of your region, exactly as the dashboard shows it. Any region works.',
  storage: '$6 per TB-month (pay as you go)',
  egress: 'Free up to 3× the volume you store, then $0.01 per GB',
  pricing: [
    { label: 'requests', value: 'No API request charges' },
    { label: 'minimums', value: '1 TB minimum on pay-as-you-go. No minimum storage duration.' },
    { label: 'yearly plans', value: 'From $59.50 per TB per year at list price' },
    { label: 'free trial', value: '10 GB' },
  ],
  pricingUrl: 'https://www.idrive.com/s3-storage-e2/pricing',
  highlights: [
    'A low flat price per terabyte',
    'No request fees and no minimum duration',
    'About twenty regions on three continents',
  ],
  consoleUrl: 'https://app.idrivee2.com/',
  consoleName: 'IDrive e2 dashboard',
  keySteps: [
    'Sign in to the IDrive e2 dashboard and enable the region you want, if it isn’t yet.',
    'Open the <strong>Access Keys</strong> tab and click <strong>Create Access Key</strong>.',
    'Give the key a name, select its region, its permission (read and write, read only or upload only) and, if you like, the buckets it applies to.',
    'Save the access key and the secret key as soon as they are generated.',
    'Copy the <strong>endpoint</strong> of that region from the dashboard.',
  ],
  keyScope:
    'A key is tied to one region and can be limited to chosen buckets, with read and write, read only or upload only. Read only is enough to browse, preview and share. A key can’t be edited once created: make a new one to change its scope.',
  connect: [
    { label: 'Provider', value: 'iDrive e2' },
    { label: 'Endpoint', value: 'The endpoint of your region, copied from the e2 dashboard' },
    { label: 'Region (optional)', value: 'Leave empty' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The access key' },
    { label: 'Secret key', value: 'The secret key' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key>
export AWS_SECRET_ACCESS_KEY=<secret key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://<your-e2-endpoint>`,
  compat: [
    { feature: 'Versioning', support: 'yes', note: 'Once enabled it can be suspended, not removed.' },
    {
      feature: 'Lifecycle rules',
      support: 'partial',
      note: 'Expiry of objects and of old versions, filtered by prefix only.',
    },
    { feature: 'Object Lock', support: 'partial', note: 'Chosen when the bucket is created.' },
    { feature: 'Presigned URLs', support: 'yes', note: 'For private buckets.' },
    { feature: 'Multipart upload', support: 'yes', note: 'Parts of at least 5 MB, up to 10,000 parts.' },
    { feature: 'Bucket policies', support: 'yes', note: 'Documented.' },
    { feature: 'ACLs', support: 'no', note: 'Not supported.' },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    { feature: 'Object tagging', support: 'yes', note: 'Documented.' },
  ],
  quirks: [
    'Don’t guess the endpoint. It depends on the region and on your account: the dashboard is the only reliable source.',
    'Keys are regional. A key created for Frankfurt doesn’t open a bucket in Virginia, even on the same account.',
    'Free egress is capped at three times the volume you store in the month; beyond that it is billed per gigabyte.',
    'e2 accepts both SigV4 and the older SigV2 signatures, so even ageing S3 tools connect.',
  ],
  fixes: [
    {
      problem: 'Couldn’t reach the server',
      fix: 'The endpoint has a typo or was built by hand. Copy it from the dashboard, without <code>https://</code> and without the bucket name.',
    },
    {
      problem: 'Access key not recognised',
      fix: 'The key belongs to another region. Check the region of the key in the Access Keys tab against the region of the bucket.',
    },
    {
      problem: 'Access denied',
      fix: 'The key is limited to other buckets, or is read only or upload only and the action needs more. Create a new key with the right permission.',
    },
    {
      problem: 'Bucket not found',
      fix: 'The bucket lives in another region than the endpoint you entered. Each region has its own endpoint and its own buckets.',
    },
  ],
  faq: [
    {
      q: 'Does IDrive e2 work with standard S3 clients?',
      a: 'Yes. e2 implements the S3 API. Copy your region’s endpoint and an access key from the e2 dashboard into Universal S3 Client and open your bucket from iPhone, iPad or Mac.',
    },
    {
      q: 'Which endpoint do I enter for IDrive e2?',
      a: 'The one shown for your region in the e2 dashboard. Endpoints are specific to a region and to your account, so there is no universal hostname to type from memory.',
    },
    {
      q: 'Do I need to enter a region for e2?',
      a: 'No. In the app the Region field is optional for e2 and can stay empty: the endpoint already points at the right region.',
    },
    {
      q: 'Can I create an upload-only key?',
      a: 'Yes. e2 access keys can be read and write, read only or upload only, and limited to chosen buckets. For the app, read and write gives every feature, and read only still allows browsing, previews and share links.',
    },
    {
      q: 'Is IDrive e2 a good alternative to Wasabi or Backblaze B2?',
      a: 'It competes on the same ground: a low flat price per terabyte with a free egress allowance. In December 2026, e2 is $6 per TB-month with no minimum duration, B2 $6.95 with none either, and Wasabi $7.99 with a 90-day minimum.',
    },
    {
      q: 'Are my e2 credentials safe in the app?',
      a: 'They are stored in the iOS Keychain and used only to sign requests to your e2 endpoint. The app has no server of its own, no account and no analytics.',
    },
  ],
  related: ['wasabi', 'backblaze-b2', 'minio'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    { label: 'e2 S3-compatible API', url: 'https://www.idrive.com/s3-storage-e2/s3-compatible-api' },
    { label: 'Access keys FAQ', url: 'https://www.idrive.com/s3-storage-e2/faq-access-keys' },
    { label: 'e2 pricing', url: 'https://www.idrive.com/s3-storage-e2/pricing' },
  ],
  group: 'independent',
};
