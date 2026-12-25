import type { Provider } from '../providers';

export const cloudflareR2: Provider = {
  slug: 'cloudflare-r2',
  name: 'Cloudflare R2',
  short: 'R2',
  appName: 'Cloudflare R2',
  tagline: 'Object storage with no egress fees, on Cloudflare’s network.',
  metaDescription:
    'Free, open-source Cloudflare R2 client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: API token, account ID, gotchas.',
  overview: [
    'R2 is Cloudflare’s object storage. It speaks the S3 API at an endpoint that is specific to your account, <code>https://&lt;account-id&gt;.r2.cloudflarestorage.com</code>, and it bills storage and operations but never data transfer out. That last point is why people move assets, backups and build artefacts to it.',
    'An S3 client needs three things to connect: the account ID, and the access key ID and secret access key of an <strong>R2 API token</strong>. A regular Cloudflare API key or a Workers token will not do. R2 has no regions to choose from: clients sign with the region <code>auto</code>, which the app sets for you.',
  ],
  endpoint: 'https://{account-id}.r2.cloudflarestorage.com',
  signingRegion: 'auto (an empty region or us-east-1 is accepted as an alias)',
  regions:
    'No regions. A bucket gets an optional location hint at creation (wnam, enam, weur, eeur, apac, oc) and can be pinned to a jurisdiction such as the EU.',
  appRegions:
    'Nothing to choose: the region is always <code>auto</code>. A bucket created in a jurisdiction (EU, FedRAMP) is only reachable at <code>&lt;account-id&gt;.eu.r2.cloudflarestorage.com</code>: for those, choose <strong>MinIO</strong> (the app’s generic S3 entry), enter that host as the server and <code>auto</code> as the region.',
  storage: '$0.015 per GB-month (Standard), rising to $0.0185',
  egress: 'Free, for every storage class',
  pricing: [
    {
      label: 'price change',
      value:
        'Standard storage goes to $0.0185 per GB-month: from 1 January 2027 for new subscriptions, from 15 March 2027 for existing pay-as-you-go ones',
    },
    {
      label: 'requests',
      value: 'Class A (writes, lists) $4.50 per million · Class B (reads) $0.36 per million',
    },
    { label: 'minimums', value: 'None on Standard. Infrequent Access has a 30-day minimum and a retrieval fee.' },
    {
      label: 'free allowance',
      value: '10 GB-month of storage, 1 million Class A and 10 million Class B operations per month (Standard only)',
    },
  ],
  pricingUrl: 'https://developers.cloudflare.com/r2/pricing/',
  highlights: ['No egress fees, whatever the volume', 'A free tier that covers small projects', 'No region to pick'],
  consoleUrl: 'https://dash.cloudflare.com/',
  consoleName: 'Cloudflare dashboard',
  keySteps: [
    'In the Cloudflare dashboard, open <strong>R2 object storage</strong> → <strong>Overview</strong>.',
    'Under <strong>Account Details</strong>, next to API Tokens, click <strong>Manage</strong>, then <strong>Create Account API token</strong> (or <strong>Create User API token</strong>).',
    'Choose <strong>Object Read &amp; Write</strong> and, if you like, restrict the token to specific buckets.',
    'Cloudflare then shows an Access Key ID and a Secret Access Key. Copy both: the secret is displayed once.',
    'Copy your <strong>Account ID</strong> from the same Account Details panel.',
  ],
  keyScope:
    'Four permission levels exist: Admin Read &amp; Write, Admin Read only, Object Read &amp; Write and Object Read only. Only the two Object levels can be limited to chosen buckets, and Object Read &amp; Write on one bucket is all the app needs. With Object Read only, browsing, previews and share links work, and uploads are refused.',
  connect: [
    { label: 'Provider', value: 'Cloudflare R2' },
    { label: 'Account ID', value: 'The 32-character account ID. Pasting the whole S3 API URL works too.' },
    { label: 'Bucket', value: 'The bucket name, as shown in the R2 dashboard' },
    { label: 'Access key', value: 'The Access Key ID of the R2 API token' },
    { label: 'Secret key', value: 'The Secret Access Key of the R2 API token' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key id>
export AWS_SECRET_ACCESS_KEY=<secret access key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://<account-id>.r2.cloudflarestorage.com \\
  --region auto`,
  compat: [
    {
      feature: 'Versioning',
      support: 'no',
      note: 'Not implemented. A deleted or overwritten object is gone.',
    },
    { feature: 'Lifecycle rules', support: 'yes', note: 'Expiry, and transition to Infrequent Access.' },
    { feature: 'Object Lock', support: 'no', note: 'The S3 Object Lock calls are not implemented.' },
    {
      feature: 'Presigned URLs',
      support: 'yes',
      note: 'From 1 second to 7 days, for GET, HEAD, PUT and DELETE. They work on the S3 endpoint only, not on a custom domain.',
    },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of 5 MiB to 5 GiB, up to 10,000, all the same size except the last. Unfinished uploads are aborted after 7 days.',
    },
    { feature: 'Bucket policies', support: 'no', note: 'Access is controlled by API tokens.' },
    { feature: 'ACLs', support: 'no', note: 'Public access is a bucket setting (r2.dev or a custom domain).' },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    {
      feature: 'Server-side encryption',
      support: 'partial',
      note: 'Everything is encrypted at rest; SSE-C (your own key) is supported, the SSE-S3 and SSE-KMS headers are not.',
    },
  ],
  quirks: [
    'S3 credentials come from <strong>R2 API tokens</strong>. The Global API Key and ordinary Cloudflare API tokens don’t work with the S3 endpoint.',
    'There is no versioning: when you delete or replace a file from the app, R2 keeps no earlier copy.',
    'A presigned link always points at <code>r2.cloudflarestorage.com</code>. If the bucket is served through a custom domain, links made by an S3 client still use the account endpoint.',
    'R2 accepts one write per second on the same object key and answers <code>429</code> beyond that. It only matters if several tools rewrite the same file in a loop.',
  ],
  fixes: [
    {
      problem: 'Access denied right after creating the token',
      fix: 'The token is probably limited to other buckets, or is an Admin Read only token. Check its bucket list and permission in <strong>Manage API Tokens</strong>.',
    },
    {
      problem: 'Access key not recognised',
      fix: 'You pasted a Cloudflare API token (a single long string) instead of the S3 pair. The S3 credentials are the <strong>Access Key ID</strong> and <strong>Secret Access Key</strong> shown on the token’s creation screen.',
    },
    {
      problem: 'Bucket not found, though it exists',
      fix: 'The bucket was created in a jurisdiction. EU and FedRAMP buckets only answer on <code>&lt;account-id&gt;.eu.r2.cloudflarestorage.com</code> (or <code>.fedramp.</code>): use the generic MinIO entry with that host.',
    },
    {
      problem: 'Couldn’t reach the server',
      fix: 'The account ID is wrong: it is the 32-character hexadecimal ID in the R2 overview, not your account name or e-mail address.',
    },
  ],
  faq: [
    {
      q: 'Is there a GUI for Cloudflare R2 on iPhone, iPad and Mac?',
      a: 'Yes. Universal S3 Client connects to R2 through its S3-compatible API. It is free and open source, and runs on iPhone, iPad, Apple Silicon Macs and Apple Vision Pro.',
    },
    {
      q: 'What do I need to connect to an R2 bucket?',
      a: 'The bucket name, your Cloudflare account ID, and the Access Key ID and Secret Access Key of an R2 API token with Object Read & Write permission. The app builds the endpoint from the account ID and signs with the region “auto”.',
    },
    {
      q: 'Can I restrict the token to a single bucket?',
      a: 'Yes. An Object Read & Write or Object Read only token can be limited to the buckets you choose when you create it. The app opens one bucket per connection and never lists the account’s buckets, so a single-bucket token is enough.',
    },
    {
      q: 'How long do R2 share links last?',
      a: 'The app creates presigned links valid for 1 hour, 1 day or 7 days. Seven days is also the maximum R2 accepts for a presigned URL.',
    },
    {
      q: 'Does R2 really charge nothing for egress?',
      a: 'Yes. Cloudflare bills storage and operations, not data transfer out, for every storage class. Downloads through a presigned link cost one Class B operation each, and the first 10 million per month are free.',
    },
    {
      q: 'Does the app work with an EU-jurisdiction bucket?',
      a: 'Yes, with the generic entry rather than the R2 one: a jurisdiction bucket has its own endpoint, <account-id>.eu.r2.cloudflarestorage.com, which you enter as the server, with “auto” as the region.',
    },
  ],
  related: ['backblaze-b2', 'aws-s3', 'wasabi'],
  guides: ['s3-presigned-urls', 's3-connection-errors', 's3-best-practices'],
  docs: [
    { label: 'R2 S3 API compatibility', url: 'https://developers.cloudflare.com/r2/api/s3/api/' },
    { label: 'R2 API tokens', url: 'https://developers.cloudflare.com/r2/api/tokens/' },
    { label: 'R2 pricing', url: 'https://developers.cloudflare.com/r2/pricing/' },
  ],
  group: 'independent',
};
