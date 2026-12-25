import type { Provider } from '../providers';

export const wasabi: Provider = {
  slug: 'wasabi',
  name: 'Wasabi',
  short: 'Wasabi',
  appName: 'Wasabi',
  tagline: 'Hot cloud storage at a flat price per terabyte, with no egress or request fees.',
  metaDescription:
    'Free, open-source Wasabi client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: access keys, regions, 90-day rule.',
  overview: [
    'Wasabi sells one thing: S3-compatible hot storage at a flat price per terabyte, with no charge for egress or API requests. The trade-offs are in the small print: a pay-as-you-go account is billed for at least 1 TB, and every object is billed for at least 90 days, even if you delete it sooner.',
    'Each region has its own endpoint, <code>s3.&lt;region&gt;.wasabisys.com</code>, and a bucket only answers on the endpoint of its region. Access keys are created in the Wasabi console, for the root user or for a sub-user with an IAM-style policy.',
  ],
  endpoint: 'https://s3.{region}.wasabisys.com',
  signingRegion: 'The region code in the endpoint, for example eu-central-1',
  regions:
    '16 regions: six in North America (N. Virginia ×2, Texas, Oregon, San Jose, Toronto), six in Europe (Amsterdam, Frankfurt, Paris, Milan and two in the UK), four in Asia-Pacific (Tokyo, Osaka, Singapore, Sydney)',
  appRegions:
    'The region list has us-east-1, us-east-2, us-central-1, us-west-1, eu-central-1 and ap-northeast-1. For the other ten (eu-central-2, eu-west-1, ap-southeast-1…), choose <strong>MinIO</strong> (the app’s generic S3 entry), enter <code>s3.&lt;region&gt;.wasabisys.com</code> as the server and the region code in the Region field.',
  storage: '$7.99 per TB-month (pay as you go)',
  egress: 'Free, within a fair-use limit: monthly egress should not exceed what you store',
  pricing: [
    { label: 'requests', value: 'No API request charges' },
    {
      label: 'minimums',
      value:
        '1 TB minimum charge per account, and a 90-day minimum storage duration (30 days with Reserved Capacity). Objects under 4 KB are billed as 4 KB.',
    },
  ],
  pricingUrl: 'https://wasabi.com/pricing',
  highlights: ['One flat price per terabyte', 'No egress or API request fees', '16 regions on three continents'],
  consoleUrl: 'https://console.wasabisys.com/',
  consoleName: 'Wasabi console',
  keySteps: [
    'Sign in to the Wasabi console and open <strong>Access Keys</strong>.',
    'Click <strong>Create Access Key</strong> and choose whether it belongs to the <strong>Root User</strong> or to a <strong>Sub-User</strong>.',
    'Click <strong>Create</strong>, then <strong>Show</strong> to reveal the secret. Copy both keys now: the secret cannot be retrieved later.',
    'Check the region of your bucket in the Buckets list: it decides the endpoint.',
  ],
  keyScope:
    'A root-user key reaches every bucket of the account. For the app, create a sub-user with a policy limited to one bucket (Wasabi policies use the AWS IAM syntax) and generate the key for that sub-user. Each user can hold two access keys.',
  connect: [
    { label: 'Provider', value: 'Wasabi' },
    { label: 'Region', value: 'The bucket’s region, for example eu-central-1 (Amsterdam)' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The access key' },
    { label: 'Secret key', value: 'The secret key' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key>
export AWS_SECRET_ACCESS_KEY=<secret key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://s3.eu-central-1.wasabisys.com \\
  --region eu-central-1`,
  compat: [
    { feature: 'Versioning', support: 'yes', note: 'Once enabled it can be suspended, not removed.' },
    { feature: 'Lifecycle rules', support: 'yes', note: 'Mind the 90-day minimum when expiring objects early.' },
    { feature: 'Object Lock', support: 'yes', note: 'Requires versioning.' },
    { feature: 'Presigned URLs', support: 'yes', note: 'Up to 7 days.' },
    { feature: 'Multipart upload', support: 'yes', note: 'Parts of 5 MB to 5 GB.' },
    { feature: 'Bucket policies', support: 'yes', note: 'AWS policy syntax.' },
    {
      feature: 'CORS',
      support: 'partial',
      note: 'Configured in the Wasabi console. The S3 PutBucketCors and GetBucketCors calls are not supported.',
    },
    { feature: 'Server-side encryption', support: 'partial', note: 'SSE-C is supported. No SSE-KMS.' },
  ],
  quirks: [
    'The 90-day rule is the one that surprises people: an object deleted after 10 days is billed for the 80 remaining ones. Wasabi suits data you keep, not files that churn.',
    'Free egress is a fair-use policy, not an unlimited one: Wasabi expects monthly downloads to stay under the volume you store.',
    'Public access to buckets is only available on some paid accounts, and never on a trial. Presigned links are not affected: they work on private buckets.',
    'Recent versions of the AWS CLI send a CRC64NVME checksum by default, which Wasabi rejects; its documentation tells you to force CRC32. The app is not affected.',
  ],
  fixes: [
    {
      problem: 'Wrong region',
      fix: 'A Wasabi bucket only answers on the endpoint of its own region. Read the region in the console’s Buckets list and pick the same one.',
    },
    {
      problem: 'Access denied with a sub-user key',
      fix: 'The sub-user’s policy doesn’t cover the bucket. It needs <code>s3:ListBucket</code> on the bucket and the object actions on <code>bucket/*</code>, as on AWS.',
    },
    {
      problem: 'Wrong secret key',
      fix: 'The secret was copied partially. It cannot be shown again: delete the key and create a new one.',
    },
    {
      problem: 'A bill higher than what the bucket holds',
      fix: 'Deleted objects are billed until their 90th day, and a pay-as-you-go account is billed for 1 TB at least. Both appear as separate lines on the invoice.',
    },
  ],
  faq: [
    {
      q: 'Is there a Wasabi client for iPhone, iPad and Mac?',
      a: 'Yes. Universal S3 Client connects to Wasabi’s S3 API from iPhone, iPad, Apple Silicon Macs and Apple Vision Pro. It is free and open source, and needs no account.',
    },
    {
      q: 'Which endpoint does my Wasabi bucket use?',
      a: 's3.<region>.wasabisys.com, where the region is the one shown for the bucket in the Wasabi console, for example s3.eu-central-1.wasabisys.com for Amsterdam. s3.wasabisys.com alone means us-east-1.',
    },
    {
      q: 'My Wasabi region isn’t in the app’s list. What do I do?',
      a: 'Use the generic entry of the provider list, MinIO, which accepts any S3 endpoint. Enter s3.<region>.wasabisys.com as the server and the region code as the region, then the bucket and keys.',
    },
    {
      q: 'What is Wasabi’s 90-day minimum storage policy?',
      a: 'On pay-as-you-go, each object is billed for at least 90 days. Delete it earlier and you still pay for the remaining days. With a Reserved Capacity plan the minimum is 30 days.',
    },
    {
      q: 'Can I share a Wasabi file with someone who has no account?',
      a: 'Yes. Create a presigned link in the app, valid for 1 hour, 1 day or 7 days, and send it. Anyone with the link can download the file until it expires, without your keys.',
    },
    {
      q: 'Is Wasabi egress really free?',
      a: 'Wasabi charges nothing for egress or API requests, under a fair-use policy: the volume you download in a month should not exceed the volume you store. It is built for storage you read occasionally, not for serving a busy website.',
    },
  ],
  related: ['backblaze-b2', 'idrive-e2', 'cloudflare-r2'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'Service URLs for each Wasabi region',
      url: 'https://docs.wasabi.com/docs/what-are-the-service-urls-for-wasabis-different-storage-regions',
    },
    { label: 'Creating an access key', url: 'https://docs.wasabi.com/docs/creating-a-new-access-key' },
    { label: 'Wasabi pricing', url: 'https://wasabi.com/pricing' },
  ],
  group: 'independent',
};
