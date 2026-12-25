import type { Provider } from '../providers';

export const backblazeB2: Provider = {
  slug: 'backblaze-b2',
  name: 'Backblaze B2',
  short: 'B2',
  appName: 'Backblaze',
  tagline: 'Low-cost storage with an S3-compatible API next to its native one.',
  metaDescription:
    'Free, open-source Backblaze B2 client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: application key, region, gotchas.',
  overview: [
    'Backblaze B2 has two APIs: its native one and an S3-compatible one, served at <code>https://s3.&lt;region&gt;.backblazeb2.com</code>. An account lives in a single region, chosen at sign-up, and the region code (<code>us-west-004</code>, <code>eu-central-003</code>…) is part of the endpoint. S3 clients sign with that same code.',
    'The credentials are an <strong>application key</strong>: its keyID is the access key, its applicationKey the secret. The account’s master application key is the one thing that does not work with the S3 API. Most people who cannot connect an S3 client to B2 are using it.',
  ],
  endpoint: 'https://s3.{region}.backblazeb2.com',
  signingRegion: 'The region code in the endpoint, for example us-west-004',
  regions:
    'US West (Sacramento, Phoenix), US East (Reston), EU Central (Amsterdam) and Canada East (Toronto). One region per account.',
  appRegions:
    'The region list has us-west-001, us-west-002 and eu-central-003. If your endpoint carries another code (us-west-004, us-east-005, ca-east-006…), choose <strong>MinIO</strong> (the app’s generic S3 entry), enter <code>s3.&lt;region&gt;.backblazeb2.com</code> as the server and the region code in the Region field.',
  storage: '$6.95 per TB-month, first 10 GB free',
  egress: 'Free up to 3× your average stored volume each month, then $0.01 per GB',
  pricing: [
    {
      label: 'requests',
      value: 'Class A, B and C calls are free on pay-as-you-go. Class D: 2,500 free per day, then $0.004 per 10,000.',
    },
    { label: 'minimums', value: 'No minimum storage duration and no minimum file size' },
    { label: 'free allowance', value: 'The first 10 GB of storage' },
  ],
  pricingUrl: 'https://www.backblaze.com/cloud-storage/pricing',
  highlights: [
    'Among the lowest prices per terabyte',
    'Free egress up to three times what you store',
    'No minimum storage duration',
  ],
  consoleUrl: 'https://secure.backblaze.com/app_keys.htm',
  consoleName: 'Backblaze account',
  keySteps: [
    'Sign in to your Backblaze account and open <strong>Application Keys</strong> (under B2 Cloud Storage).',
    'Click <strong>Add a New Application Key</strong>. Give it a name, allow access to one bucket or to all, and choose <strong>Read and Write</strong>.',
    'Copy the <strong>keyID</strong> and the <strong>applicationKey</strong>. The applicationKey appears once.',
    'Note your S3 endpoint, shown on the bucket in the Buckets page: <code>s3.&lt;region&gt;.backblazeb2.com</code>.',
  ],
  keyScope:
    'A key can be limited to one bucket, to a file-name prefix, to Read Only or Write Only, and given an expiry. A bucket-restricted key cannot list bucket names unless you tick “Allow List All Bucket Names”; the app never asks for that list, so you can leave it off.',
  connect: [
    { label: 'Provider', value: 'Backblaze' },
    { label: 'Region', value: 'The code in your endpoint: us-west-001, us-west-002 or eu-central-003' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The keyID of the application key' },
    { label: 'Secret key', value: 'The applicationKey' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<keyID>
export AWS_SECRET_ACCESS_KEY=<applicationKey>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://s3.us-west-004.backblazeb2.com \\
  --region us-west-004`,
  compat: [
    {
      feature: 'Versioning',
      support: 'yes',
      note: 'Buckets are always versioned. What is kept, and for how long, is decided by the bucket’s Lifecycle Settings.',
    },
    { feature: 'Lifecycle rules', support: 'yes', note: 'Through the S3 API or the bucket’s Lifecycle Settings.' },
    {
      feature: 'Object Lock',
      support: 'yes',
      note: 'Can be enabled on an existing bucket, not disabled afterwards.',
    },
    { feature: 'Presigned URLs', support: 'yes', note: 'For downloads and uploads.' },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of 5 MB to 5 GB, up to 10,000 parts, files up to 10 TB.',
    },
    {
      feature: 'ACLs',
      support: 'partial',
      note: 'Bucket level only: private or public-read. No object ACLs.',
    },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    { feature: 'Server-side encryption', support: 'yes', note: 'SSE-B2 and SSE-C. No SSE-KMS.' },
    { feature: 'Object tagging', support: 'no', note: 'Not supported, like IAM roles and static website hosting.' },
  ],
  quirks: [
    'The <strong>master application key does not work</strong> with the S3-compatible API. Create a standard application key.',
    'B2 buckets are always versioned. Overwriting a file keeps the previous version, and deleting a file by name removes only its most recent version: older versions continue to exist until the bucket’s Lifecycle Settings remove them (“Keep only the last version of the file”).',
    'Only SigV4 over HTTPS is accepted. Very old tools that sign with SigV2 fail.',
    'An account has one region. To use another region you need another Backblaze account, with its own keys and endpoint.',
  ],
  fixes: [
    {
      problem: 'Access key not recognised',
      fix: 'You are using the master application key, or the account ID. Create an application key under <strong>Application Keys</strong> and use its keyID.',
    },
    {
      problem: 'Wrong region',
      fix: 'The region is the middle of your endpoint: in <code>s3.us-west-004.backblazeb2.com</code> it is <code>us-west-004</code>. A key from one region’s account never works on another region’s endpoint.',
    },
    {
      problem: 'Access denied',
      fix: 'The key is restricted to another bucket or to a prefix, or is Read Only and you are uploading. Open the key’s details in Application Keys to check.',
    },
    {
      problem: 'Storage doesn’t go down after deleting',
      fix: 'Older versions of the files still exist. Set the bucket’s Lifecycle Settings to “Keep only the last version of the file”, or to keep prior versions for a number of days only.',
    },
  ],
  faq: [
    {
      q: 'Does Backblaze B2 work with S3 clients?',
      a: 'Yes. B2 exposes an S3-compatible endpoint, https://s3.<region>.backblazeb2.com, and Universal S3 Client connects to it from iPhone, iPad and Mac with a standard application key.',
    },
    {
      q: 'Why doesn’t my B2 master key work?',
      a: 'Backblaze excludes the master application key from the S3-compatible API. Create an application key in the Application Keys page: its keyID and applicationKey are the access key and secret of any S3 client.',
    },
    {
      q: 'How do I find my B2 region?',
      a: 'It is in the S3 endpoint shown on your bucket, for example us-west-004 in s3.us-west-004.backblazeb2.com. The account’s region was chosen at sign-up and cannot be changed.',
    },
    {
      q: 'My B2 region isn’t in the app’s list. What do I do?',
      a: 'Use the generic entry of the provider list, MinIO, which accepts any S3 endpoint. Enter s3.<region>.backblazeb2.com as the server and the region code as the region, then the bucket and keys as usual.',
    },
    {
      q: 'Do deleted files really disappear from B2?',
      a: 'Not always. B2 buckets are always versioned: deleting a file by name removes its most recent version, and older versions continue to exist. If the file had been overwritten, an earlier version takes its place. The bucket’s Lifecycle Settings decide how long old versions are kept.',
    },
    {
      q: 'Can I check my backups on B2 from my phone?',
      a: 'Yes. The app lists the bucket with sizes and dates, sorts by date or size, previews text, JSON, YAML and CSV files, and makes a presigned link when you need to pull an archive from another machine.',
    },
  ],
  related: ['wasabi', 'cloudflare-r2', 'idrive-e2'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'B2 S3-compatible API',
      url: 'https://www.backblaze.com/docs/cloud-storage-s3-compatible-api',
    },
    {
      label: 'Create and manage application keys',
      url: 'https://www.backblaze.com/docs/cloud-storage-create-and-manage-app-keys',
    },
    { label: 'B2 pricing', url: 'https://www.backblaze.com/cloud-storage/pricing' },
  ],
  group: 'independent',
};
