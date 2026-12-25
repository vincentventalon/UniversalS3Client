import type { Provider } from '../providers';

export const vultr: Provider = {
  slug: 'vultr',
  name: 'Vultr Object Storage',
  short: 'Vultr',
  appName: 'MinIO',
  tagline: 'S3-compatible storage next to your Vultr instances, in 14 cities.',
  metaDescription:
    'Free, open-source Vultr Object Storage client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: hostname and S3 keys.',
  overview: [
    'Vultr Object Storage is sold as a subscription attached to a cluster: you choose a location and a tier, and Vultr gives you a hostname such as <code>ewr1.vultrobjects.com</code> with one pair of S3 keys. Everything a client needs is on a single screen of the customer portal.',
    'Two details matter when connecting an S3 tool. The hostname carries the cluster number (<code>ewr1</code>, <code>ewr2</code>, <code>sgp1</code>…), so it has to be copied, not guessed. And the keys belong to the subscription: one subscription, one key pair, valid for all of its buckets.',
  ],
  endpoint: 'https://{cluster}.vultrobjects.com',
  signingRegion: 'Ignored by Vultr: any value works, us-east-1 by convention',
  regions:
    '19 clusters in 14 cities: New Jersey, Chicago, Los Angeles, Seattle, Silicon Valley, Atlanta, Amsterdam, London, Milan, Bangalore, Delhi, Singapore, Tokyo and Sydney',
  appRegions:
    'Connect with <strong>MinIO</strong>, the app’s generic S3 entry, and the hostname of your subscription. The provider list also has a Vultr entry, but its short region codes (ewr, lax, sgp…) build hostnames without the cluster number, which Vultr doesn’t serve.',
  storage: 'From $18 per month (Standard tier), 1,000 GB included, then $0.018 per GB',
  egress: '1,000 GB per month included, then $0.01 per GB',
  pricing: [
    {
      label: 'tiers',
      value:
        'Archival $6, Standard $18, Premium $36, Performance $50, Accelerated $100 per month, each with 1,000 GB of storage and 1,000 GB of outbound transfer',
    },
    { label: 'incoming traffic', value: 'Free' },
    {
      label: 'minimums',
      value: 'The monthly fee of the tier. Changing tier means a new subscription and a migration.',
    },
  ],
  pricingUrl: 'https://docs.vultr.com/support/platform/billing/how-is-object-storage-billed',
  highlights: [
    'Clusters in 14 cities on four continents',
    'Five tiers, from Archival to Accelerated',
    'Hostname and keys on one screen',
  ],
  consoleUrl: 'https://my.vultr.com/objectstorage/',
  consoleName: 'Vultr customer portal',
  keySteps: [
    'In the customer portal, open <strong>Storage</strong> → <strong>Object Storage</strong> and click <strong>Manage</strong> on your subscription (create one first if needed).',
    'Find the <strong>S3 Credentials</strong> section: it shows the hostname, the access key and the secret key.',
    'Click <strong>Show Secret Key</strong> and copy the three values.',
    'Create a bucket in the <strong>Buckets</strong> tab if you don’t have one yet.',
  ],
  keyScope:
    'A subscription has a single key pair with full access to its buckets; there is no per-bucket or read-only key. The secret can be displayed again at any time. <strong>Regenerate S3 Credentials</strong> invalidates both keys at once, in every tool that uses them.',
  connect: [
    { label: 'Provider', value: 'MinIO (“Self-hosted or any S3-compatible server”)' },
    { label: 'Server', value: 'The hostname of the subscription, for example ewr1.vultrobjects.com' },
    { label: 'Region (optional)', value: 'Leave empty' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The access key of the subscription' },
    { label: 'Secret key', value: 'The secret key of the subscription' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key>
export AWS_SECRET_ACCESS_KEY=<secret key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://ewr1.vultrobjects.com`,
  compat: [
    {
      feature: 'Versioning',
      support: 'yes',
      note: 'Not on the Archival tier: versioning and Archival can’t be active on the same bucket.',
    },
    { feature: 'Lifecycle rules', support: 'yes', note: 'Per bucket.' },
    { feature: 'Presigned URLs', support: 'yes', note: 'For private buckets.' },
    { feature: 'Multipart upload', support: 'yes', note: 'Supported.' },
    { feature: 'Bucket policies', support: 'yes', note: 'AWS policy syntax.' },
    { feature: 'ACLs', support: 'yes', note: 'Per bucket and per object.' },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    { feature: 'Object tagging', support: 'yes', note: 'Supported.' },
    {
      feature: 'Static website, replication, notifications',
      support: 'no',
      note: 'Not available, like access logging and inventory.',
    },
  ],
  quirks: [
    'The hostname has a number: <code>ewr1.vultrobjects.com</code>, not <code>ewr.vultrobjects.com</code>. The short form doesn’t resolve.',
    'Keys are per subscription. With subscriptions in two locations you have two hostnames and two key pairs: add one connection for each.',
    'Vultr may compress downloads on the fly, so the size announced by the server can differ from the file’s size.',
    'Request limits depend on the tier, from 800 operations per second on Standard to 10,000 on Accelerated, and the bucket limit is 100.',
  ],
  fixes: [
    {
      problem: 'Couldn’t reach the server',
      fix: 'The hostname is missing its cluster number, or belongs to another subscription. Copy it from the <strong>S3 Credentials</strong> section of the subscription.',
    },
    {
      problem: 'The Vultr entry of the provider list doesn’t connect',
      fix: 'Its region codes produce hostnames such as <code>ewr.vultrobjects.com</code>, which don’t resolve. Use the generic MinIO entry with the full hostname instead.',
    },
    {
      problem: 'Access key not recognised',
      fix: 'The keys come from another subscription, or were regenerated. Each subscription has its own pair, and regenerating expires the old one immediately.',
    },
    {
      problem: 'Bucket not found',
      fix: 'The bucket was created under another subscription, hence on another hostname. Buckets are listed per subscription in the portal.',
    },
  ],
  faq: [
    {
      q: 'Does Universal S3 Client work with Vultr Object Storage?',
      a: 'Yes, through the generic S3 entry of the provider list, called MinIO. Enter the hostname of your subscription, for example ewr1.vultrobjects.com, then the bucket name and the subscription’s keys.',
    },
    {
      q: 'Where do I find my Vultr S3 keys?',
      a: 'In the customer portal, under Storage → Object Storage → Manage, in the S3 Credentials section. It lists the hostname, the access key and the secret key, and the secret can be shown again later.',
    },
    {
      q: 'Can I use one key pair for all Vultr locations?',
      a: 'No. Each Object Storage subscription is tied to one cluster and has its own key pair and hostname. Add each subscription as a separate connection in the app.',
    },
    {
      q: 'Which region do I enter for Vultr?',
      a: 'None. Vultr ignores the region of the S3 signature, so the optional Region field can stay empty. What identifies the location is the hostname.',
    },
    {
      q: 'Can I create a read-only key for a Vultr bucket?',
      a: 'No. A subscription has a single key pair with full access to all of its buckets. To share one file without sharing keys, create a presigned link in the app; to restrict a bucket, write a bucket policy.',
    },
    {
      q: 'How much does Vultr Object Storage cost?',
      a: 'In December 2026 the Standard tier costs $18 per month and includes 1,000 GB of storage and 1,000 GB of outbound transfer; extra storage is $0.018 per GB. The Archival tier starts at $6 and the faster tiers at $36, $50 and $100.',
    },
  ],
  related: ['digitalocean-spaces', 'linode', 'minio'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'S3 compatibility matrix',
      url: 'https://docs.vultr.com/products/storage/object-storage/s3-compatibility-matrix',
    },
    {
      label: 'Managing S3 credentials',
      url: 'https://docs.vultr.com/products/storage/object-storage/management/manage-credentials',
    },
    {
      label: 'How Object Storage is billed',
      url: 'https://docs.vultr.com/support/platform/billing/how-is-object-storage-billed',
    },
  ],
  group: 'independent',
};
