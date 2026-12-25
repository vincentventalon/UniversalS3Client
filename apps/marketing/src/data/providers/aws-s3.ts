import type { Provider } from '../providers';

export const awsS3: Provider = {
  slug: 'aws-s3',
  name: 'AWS S3',
  short: 'S3',
  appName: 'AWS',
  tagline: 'The original object storage, and the API every other provider on this site imitates.',
  metaDescription:
    'Free, open-source AWS S3 client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: IAM key, minimal policy, regions.',
  overview: [
    'Amazon S3 is the service that defined the API: buckets, object keys, and requests signed with an access key pair (Signature Version 4). Every bucket lives in one region and is reached at <code>s3.{region}.amazonaws.com</code>. A request signed for another region is refused, which is the most common reason an S3 client fails to connect.',
    'Universal S3 Client talks to that API directly from your device. You give it a bucket name, the bucket’s region and an IAM access key; it then lists the bucket, uploads, renames, copies and deletes objects, and signs time-limited download links. It needs read and write on that one bucket, not account-wide S3 access.',
  ],
  endpoint: 'https://s3.{region}.amazonaws.com',
  signingRegion: 'The bucket’s region code, for example eu-west-3',
  regions: '35 commercial regions, plus 2 AWS GovCloud (US) regions',
  appRegions:
    'The region list has 31 commercial regions and both GovCloud regions. For a bucket in a region AWS opened more recently, choose <strong>MinIO</strong> (the app’s generic S3 entry) and enter <code>s3.&lt;region&gt;.amazonaws.com</code> as the server, with the region code in the Region field.',
  storage: '$0.023 per GB-month (S3 Standard, us-east-1, first 50 TB)',
  egress: '100 GB per month free, then $0.09 per GB (first 10 TB)',
  pricing: [
    { label: 'requests', value: 'PUT, COPY, POST, LIST $0.005 per 1,000 · GET $0.0004 per 1,000 · DELETE free' },
    {
      label: 'minimums',
      value: 'None on S3 Standard. The infrequent-access and Glacier classes bill a minimum storage duration.',
    },
    {
      label: 'free allowance',
      value: 'New accounts get credits (up to $200) instead of the former 12-month free tier',
    },
  ],
  pricingUrl: 'https://aws.amazon.com/s3/pricing/',
  highlights: [
    'The reference implementation of the S3 API',
    'IAM policies down to one bucket or one prefix',
    '35 commercial regions',
  ],
  consoleUrl: 'https://console.aws.amazon.com/iam/',
  consoleName: 'IAM console',
  keySteps: [
    'Open the IAM console and go to <strong>Users</strong>. Create a user for the app (it needs no console access), or pick an existing one.',
    'Attach a policy that allows listing the bucket and reading, writing and deleting its objects. The minimal policy is below.',
    'Open the user, then <strong>Security credentials</strong> → <strong>Access keys</strong> → <strong>Create access key</strong>.',
    'Copy the access key ID and the secret access key right away: AWS shows the secret only at creation.',
  ],
  keyScope:
    'The app never lists the buckets of the account, so <code>s3:ListAllMyBuckets</code> is not needed and a policy limited to one bucket is enough. Don’t use root account keys, and keep <code>AmazonS3FullAccess</code> for the cases where the key really must reach every bucket.',
  keyExample: {
    title: 'Minimal IAM policy for one bucket',
    code: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::my-bucket"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:AbortMultipartUpload"],
      "Resource": "arn:aws:s3:::my-bucket/*"
    }
  ]
}`,
  },
  connect: [
    { label: 'Provider', value: 'AWS' },
    { label: 'Region', value: 'The bucket’s region, for example eu-west-3 (Paris)' },
    { label: 'Bucket', value: 'The bucket name, as shown in the S3 console' },
    { label: 'Access key', value: 'The access key ID (20 characters, starts with AKIA)' },
    { label: 'Secret key', value: 'The secret access key' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=AKIA...
export AWS_SECRET_ACCESS_KEY=...
aws s3 ls s3://my-bucket --region eu-west-3`,
  compat: [
    {
      feature: 'Versioning',
      support: 'yes',
      note: 'Per bucket. Deleting a file then adds a delete marker; earlier versions stay until a lifecycle rule removes them.',
    },
    { feature: 'Lifecycle rules', support: 'yes', note: 'Transitions between storage classes and expiry.' },
    { feature: 'Object Lock', support: 'yes', note: 'Governance and compliance modes, on versioned buckets.' },
    {
      feature: 'Presigned URLs',
      support: 'yes',
      note: 'Up to 7 days when signed with an IAM user key, which is what the app does.',
    },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of 5 MiB to 5 GiB, up to 10,000 parts per object.',
    },
    { feature: 'Bucket policies', support: 'yes', note: 'The usual way to share a bucket across accounts.' },
    {
      feature: 'ACLs',
      support: 'partial',
      note: 'Disabled by default on new buckets (bucket owner enforced). Use policies.',
    },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    {
      feature: 'Server-side encryption',
      support: 'yes',
      note: 'SSE-S3 is applied to every new object by default; SSE-KMS is optional.',
    },
  ],
  quirks: [
    'A bucket belongs to one region. If you pick another one, AWS says where the bucket really is and the app shows that region in its error message.',
    'New buckets block public access and have ACLs disabled. This doesn’t affect the app, which signs every request with your key.',
    'On a versioned bucket, deleting a file from any S3 client only adds a delete marker. The earlier versions remain in the bucket, and on the bill, until a lifecycle rule expires them.',
    'Temporary credentials (keys starting with <code>ASIA</code>, from STS or IAM Identity Center) need a session token. The app has no field for one: use a long-lived IAM user key.',
  ],
  fixes: [
    {
      problem: 'Wrong region',
      fix: 'AWS answers <code>PermanentRedirect</code> or <code>AuthorizationHeaderMalformed</code> when the request is signed for another region. Pick the region shown next to the bucket in the S3 console.',
    },
    {
      problem: 'Access denied',
      fix: 'The key is valid but its policy doesn’t cover the bucket. <code>s3:ListBucket</code> goes on <code>arn:aws:s3:::my-bucket</code> and the object actions on <code>arn:aws:s3:::my-bucket/*</code>: two different resources, and forgetting one of them is the classic mistake.',
    },
    {
      problem: 'Access key not recognised',
      fix: '<code>InvalidAccessKeyId</code> means the key was deleted or deactivated, or belongs to another partition: GovCloud keys only work in GovCloud regions.',
    },
    {
      problem: 'Wrong secret key',
      fix: '<code>SignatureDoesNotMatch</code> is almost always a secret pasted with a missing character or a trailing space. If the secret is lost, create a new access key: AWS never shows it again.',
    },
  ],
  faq: [
    {
      q: 'Is there a free S3 browser for iPhone, iPad and Mac?',
      a: 'Yes. Universal S3 Client is free and open source. It runs on iPhone and iPad (iOS 15.1 or later), on Apple Silicon Macs and on Apple Vision Pro, and connects to an S3 bucket with an IAM access key. No subscription, no ads, no account.',
    },
    {
      q: 'Which IAM permissions does the app need?',
      a: 's3:ListBucket on the bucket, and s3:GetObject, s3:PutObject, s3:DeleteObject and s3:AbortMultipartUpload on its objects. The app does not call ListAllMyBuckets, so a key limited to a single bucket works.',
    },
    {
      q: 'Can I see all the buckets of my AWS account?',
      a: 'Not as a list. Each connection in the app opens one bucket, by name. Add one connection per bucket: “Copy Settings” reuses the provider and keys of a connection you already have.',
    },
    {
      q: 'Does it work with SSO or temporary credentials?',
      a: 'No. The app signs requests with a long-lived access key ID and secret access key. Temporary credentials from STS or IAM Identity Center need a session token, and there is no field for it.',
    },
    {
      q: 'Can I download a file from S3 to my iPhone?',
      a: 'The app previews images, JSON, YAML, CSV and text files in place, and creates presigned links valid for 1 hour, 1 day or 7 days. To save a file on the device, open its link in the browser. There is no built-in “Save to Files”.',
    },
    {
      q: 'Where are my AWS keys stored?',
      a: 'In the iOS Keychain, on your device. The app has no server and no analytics: requests are signed locally and go from your device to the S3 endpoint.',
    },
  ],
  related: ['cloudflare-r2', 'backblaze-b2', 'google-cloud-storage'],
  guides: ['s3-best-practices', 's3-presigned-urls', 's3-connection-errors', 'host-static-website-s3-cloudfront'],
  docs: [
    { label: 'S3 endpoints and regions', url: 'https://docs.aws.amazon.com/general/latest/gr/s3.html' },
    {
      label: 'Managing IAM access keys',
      url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/access-keys-admin-managed.html',
    },
    { label: 'S3 pricing', url: 'https://aws.amazon.com/s3/pricing/' },
  ],
  group: 'hyperscaler',
};
