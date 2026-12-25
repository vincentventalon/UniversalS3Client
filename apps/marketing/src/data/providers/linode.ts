import type { Provider } from '../providers';

export const linode: Provider = {
  slug: 'linode',
  name: 'Linode Object Storage',
  short: 'Linode',
  appName: 'Linode',
  tagline: 'Akamai Cloud’s S3-compatible storage, for a flat $5 a month.',
  metaDescription:
    'Free, open-source Linode (Akamai) Object Storage client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: keys, endpoint.',
  overview: [
    'Linode Object Storage, now part of Akamai Cloud, is S3-compatible storage with a flat $5 monthly fee that covers 250 GB and 1 TB of transfer. A bucket lives on an <strong>S3 endpoint</strong> such as <code>us-east-1.linodeobjects.com</code> or <code>fr-par-1.linodeobjects.com</code>, and it only answers there.',
    'The older data centres are known by a cluster ID (us-east-1, eu-central-1, ap-south-1). The newer ones follow a country-city pattern (us-ord-1, fr-par-1, jp-osa-1) and a region can even have several endpoints. So the rule is simple: read the endpoint on the bucket’s details page and use exactly that.',
  ],
  endpoint: 'https://{endpoint}.linodeobjects.com',
  signingRegion: 'The app signs with the region you pick; the endpoint is what identifies the data centre',
  regions:
    '26 regions, among them Newark, Atlanta, Chicago, Los Angeles, Miami, Seattle, Washington, Frankfurt, Paris, London, Madrid, Milan, Amsterdam, Stockholm, Singapore, Tokyo, Osaka, Chennai, Mumbai, Jakarta, Melbourne and São Paulo',
  appRegions:
    'The <strong>Cluster ID</strong> field is free text: type the first part of the bucket’s hostname, whatever the data centre. The Region list only has the three original clusters (us-east-1, eu-central-1, ap-south-1); if the connection test fails for a newer endpoint, use <strong>MinIO</strong> (the app’s generic S3 entry) with the full hostname as the server.',
  storage: '$5 per month, 250 GB included, then $0.02 per GB',
  egress: '1 TB per month included, then $0.005 per GB in most regions',
  pricing: [
    { label: 'requests', value: 'No API request charges' },
    {
      label: 'transfer overage',
      value: '$0.005 per GB, except Jakarta ($0.015) and São Paulo ($0.007)',
    },
    { label: 'minimums', value: 'The $5 monthly fee, charged as long as Object Storage is enabled on the account' },
  ],
  pricingUrl: 'https://www.akamai.com/cloud/pricing/object-storage',
  highlights: ['A flat $5 a month to start', 'No request charges', 'Keys limited per bucket, read-only or read/write'],
  consoleUrl: 'https://cloud.linode.com/object-storage/access-keys',
  consoleName: 'Cloud Manager',
  keySteps: [
    'In Cloud Manager, open <strong>Object Storage</strong>, then the <strong>Access Keys</strong> tab.',
    'Click <strong>Create Access Key</strong>, give it a label and select the region(s) of your buckets.',
    'Turn on <strong>Limited Access</strong> to give the key Read Only or Read/Write on chosen buckets, or leave it off for full access.',
    'Copy the access key and the secret key. The secret is shown once.',
    'Open your bucket’s details and note its endpoint hostname, for example <code>us-east-1.linodeobjects.com</code>.',
  ],
  keyScope:
    'A limited key lists buckets with No Access, Read Only or Read/Write for each. Read Only is enough to browse, preview and share; uploads, renames and deletes need Read/Write. The permissions of a key can’t be edited afterwards: create a new key to change them.',
  connect: [
    { label: 'Provider', value: 'Linode' },
    { label: 'Cluster ID', value: 'The first part of the bucket’s hostname, for example us-east-1 or fr-par-1' },
    { label: 'Region', value: 'The matching cluster, or the nearest of the three listed' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The access key' },
    { label: 'Secret key', value: 'The secret key' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key>
export AWS_SECRET_ACCESS_KEY=<secret key>
# recent AWS CLI versions need this for uploads to Linode
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required
aws s3 ls s3://my-bucket \\
  --endpoint-url https://us-east-1.linodeobjects.com`,
  compat: [
    {
      feature: 'Versioning',
      support: 'partial',
      note: 'On the newer endpoint types (E2, E3) only.',
    },
    { feature: 'Lifecycle rules', support: 'yes', note: 'On every endpoint type.' },
    { feature: 'Object Lock', support: 'yes', note: 'On every endpoint type.' },
    { feature: 'Presigned URLs', support: 'yes', note: 'For private buckets.' },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of 5 MiB to 5 GiB, up to 10,000 parts, objects up to 5 TiB.',
    },
    { feature: 'Bucket policies', support: 'yes', note: 'On every endpoint type.' },
    {
      feature: 'ACLs',
      support: 'partial',
      note: 'Bucket ACLs everywhere; object ACLs on the legacy endpoint types (E0, E1) only.',
    },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    {
      feature: 'Server-side encryption',
      support: 'partial',
      note: 'SSE-C everywhere; SSE-S3 on E2 and E3 only.',
    },
    {
      feature: 'Static website, custom domains',
      support: 'partial',
      note: 'On the legacy endpoint types (E0, E1) only.',
    },
  ],
  quirks: [
    'Akamai documents that the data-integrity checksums recent AWS tools send by default are <strong>not supported</strong>: with AWS CLI 2.23 or boto3 1.36 and later, uploads can fail with <code>SignatureDoesNotMatch</code>, <code>MissingContentLength</code> or <code>NotImplemented</code>. The app is not affected.',
    'What a bucket supports depends on its endpoint type, E0 to E3, shown in Cloud Manager. Versioning needs E2 or E3; static websites and object ACLs need E0 or E1.',
    'An access key is created for one or more regions and only works on buckets in those regions.',
    'Request limits are per bucket: 750 requests per second on E0 and E1; on E2 and E3, by default 2,000 GET, 500 PUT, 100 LIST and 200 DELETE per second.',
  ],
  fixes: [
    {
      problem: 'Bucket not found',
      fix: 'The Cluster ID doesn’t match the bucket’s endpoint. Copy the hostname from the bucket’s details page and keep everything before <code>.linodeobjects.com</code>.',
    },
    {
      problem: 'Access key not recognised',
      fix: 'The key wasn’t created for the bucket’s region. Create a new access key and tick that region.',
    },
    {
      problem: 'Access denied',
      fix: 'The key has Limited Access without this bucket, or Read Only while you are uploading. Key permissions can’t be edited: create a new key.',
    },
    {
      problem: 'Uploads fail from the AWS CLI',
      fix: 'Set <code>AWS_REQUEST_CHECKSUM_CALCULATION=when_required</code> and <code>AWS_RESPONSE_CHECKSUM_VALIDATION=when_required</code>. Akamai notes this may not cover every command; older CLI versions are not concerned.',
    },
  ],
  faq: [
    {
      q: 'How do I connect an S3 client to Linode Object Storage?',
      a: 'Create an access key under Object Storage → Access Keys in Cloud Manager, then point the client at the bucket’s endpoint, <endpoint>.linodeobjects.com. In Universal S3 Client, choose Linode and type the first part of that hostname as the Cluster ID.',
    },
    {
      q: 'What is a Linode cluster ID?',
      a: 'The first part of the bucket’s hostname. For the original data centres it is us-east-1 (Newark), eu-central-1 (Frankfurt) or ap-south-1 (Singapore). Newer ones look like us-ord-1 or fr-par-1. The bucket’s details page shows the exact hostname.',
    },
    {
      q: 'Is there a free Linode Object Storage browser for iOS?',
      a: 'Yes. Universal S3 Client is free and open source. It opens Linode buckets from iPhone, iPad and Apple Silicon Macs, uploads and organises files and creates presigned share links.',
    },
    {
      q: 'Can I restrict what the app can access?',
      a: 'Yes. Turn on Limited Access when creating the key and grant Read Only or Read/Write on the buckets you choose. The app opens one bucket per connection and never needs the list of all buckets.',
    },
    {
      q: 'Why do uploads to Linode fail from recent AWS tools?',
      a: 'Since January 2025 the AWS CLI and SDKs add data-integrity checksums by default, and Akamai documents that Linode Object Storage does not support them. Setting request checksum calculation to “when required” often fixes it, though Akamai warns that it does not cover every case.',
    },
    {
      q: 'Is Linode Object Storage the same as Akamai Object Storage?',
      a: 'Yes. Linode became Akamai Cloud; the product, Cloud Manager and the linodeobjects.com hostnames are the same, and the app lists it under Linode.',
    },
  ],
  related: ['digitalocean-spaces', 'vultr', 'backblaze-b2'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'Endpoint types and regions',
      url: 'https://techdocs.akamai.com/cloud-computing/docs/endpoint-types',
    },
    {
      label: 'Manage access keys',
      url: 'https://techdocs.akamai.com/cloud-computing/docs/manage-access-keys',
    },
    { label: 'Object Storage pricing', url: 'https://www.akamai.com/cloud/pricing/object-storage' },
  ],
  group: 'independent',
};
