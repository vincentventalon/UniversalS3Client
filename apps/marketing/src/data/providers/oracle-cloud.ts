import type { Provider } from '../providers';

export const oracleCloud: Provider = {
  slug: 'oracle-cloud',
  name: 'Oracle Cloud (OCI)',
  short: 'OCI',
  appName: 'Oracle',
  tagline: 'OCI Object Storage, through its Amazon S3 Compatibility API.',
  metaDescription:
    'Free, open-source Oracle Cloud Object Storage client for iPhone, iPad and Mac. Setup guide for the S3 Compatibility API: Customer Secret Key, namespace, region.',
  overview: [
    'OCI Object Storage has a native API and, next to it, an <strong>Amazon S3 Compatibility API</strong>. Its endpoint contains two things you have to know: your tenancy’s Object Storage <strong>namespace</strong> and the <strong>region</strong> of the bucket, as in <code>https://&lt;namespace&gt;.compat.objectstorage.&lt;region&gt;.oci.customer-oci.com</code>.',
    'S3 clients authenticate with a <strong>Customer Secret Key</strong>, a pair generated in your user profile. OCI’s regular API signing keys (the PEM files used by the OCI CLI) don’t work here. One more thing to know: the S3 API only sees buckets in the compartment designated for it, the root compartment unless an administrator chose another one.',
  ],
  endpoint: 'https://{namespace}.compat.objectstorage.{region}.oci.customer-oci.com',
  signingRegion: 'The OCI region identifier, for example eu-frankfurt-1',
  regions: '44 commercial regions (us-ashburn-1, eu-frankfurt-1, ap-tokyo-1, sa-saopaulo-1…)',
  appRegions:
    'The region list has 11 of them: Ashburn, Phoenix, Amsterdam, Frankfurt, Zurich, Mumbai, Seoul, Sydney, Tokyo, Toronto and São Paulo. For any other region, choose <strong>MinIO</strong> (the app’s generic S3 entry), enter <code>&lt;namespace&gt;.compat.objectstorage.&lt;region&gt;.oci.customer-oci.com</code> as the server and the region identifier in the Region field.',
  storage: '$0.0255 per GB-month (Standard), first 10 GB free',
  egress: 'First 10 TB per month free, then from $0.0085 per GB (North America, Europe)',
  pricing: [
    { label: 'requests', value: '$0.0034 per 10,000 requests, first 50,000 per month free' },
    { label: 'minimums', value: 'None on the Standard tier. Infrequent Access and Archive have minimum retention.' },
    { label: 'free allowance', value: 'Always Free: 20 GB of storage across tiers and 50,000 API requests per month' },
  ],
  pricingUrl: 'https://www.oracle.com/cloud/price-list/',
  highlights: [
    '10 TB of outbound transfer free each month',
    'A dedicated S3 compatibility endpoint',
    '44 commercial regions',
  ],
  consoleUrl: 'https://cloud.oracle.com/',
  consoleName: 'OCI Console',
  keySteps: [
    'In the OCI Console, open the <strong>Profile</strong> menu (top right) and choose <strong>My Profile</strong>.',
    'Open <strong>Customer secret keys</strong> and click <strong>Generate secret key</strong>. Give it a name.',
    'Copy the secret key immediately: it is shown once. The <strong>access key</strong> is listed afterwards, next to the key’s name.',
    'Find your <strong>Object Storage namespace</strong> on the Tenancy details page (or in any bucket’s details).',
  ],
  keyScope:
    'A Customer Secret Key acts as its user: it can do whatever that user’s IAM policies allow. For the app, create a user in a group whose policy only allows managing objects in one bucket or one compartment, and generate the key for that user.',
  keyExample: {
    title: 'IAM policy for one bucket',
    code: `Allow group S3AppUsers to read buckets in compartment storage
Allow group S3AppUsers to manage objects in compartment storage
  where target.bucket.name = 'my-bucket'`,
  },
  connect: [
    { label: 'Provider', value: 'Oracle' },
    { label: 'Namespace', value: 'The Object Storage namespace of the tenancy (a short string such as axaxnpcrorw5)' },
    { label: 'Region', value: 'The bucket’s region, for example eu-frankfurt-1' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The access key of the Customer Secret Key' },
    { label: 'Secret key', value: 'The secret key, copied when it was generated' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key>
export AWS_SECRET_ACCESS_KEY=<secret key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://<namespace>.compat.objectstorage.eu-frankfurt-1.oci.customer-oci.com \\
  --region eu-frankfurt-1`,
  compat: [
    {
      feature: 'Listing, upload, copy, delete',
      support: 'yes',
      note: 'Bucket, object and multipart operations, signed with SigV4.',
    },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Up to 10,000 parts, objects up to 10 TiB.',
    },
    {
      feature: 'Versioning',
      support: 'partial',
      note: 'Version IDs are returned, but versioning is switched on in the OCI Console.',
    },
    { feature: 'Lifecycle rules', support: 'no', note: 'Not in the S3 API. Use OCI’s lifecycle policies.' },
    { feature: 'Bucket policies', support: 'no', note: 'Access is managed with OCI IAM policies.' },
    { feature: 'ACLs', support: 'no', note: 'No object ACLs.' },
    { feature: 'CORS', support: 'no', note: 'Not in the S3 API.' },
    {
      feature: 'Server-side encryption',
      support: 'partial',
      note: 'Always encrypted at rest; SSE-C and Vault keys are supported.',
    },
  ],
  quirks: [
    'S3 credentials are <strong>Customer Secret Keys</strong>. API signing keys, auth tokens and the OCI CLI config don’t work with the S3 endpoint.',
    'The S3 API works in one compartment per tenancy, the root compartment by default. An administrator can designate another one for the S3 Compatibility API. Buckets elsewhere are invisible to S3 clients.',
    'The endpoint embeds the namespace, which is not your tenancy name: it is an auto-generated string, the same for every region.',
    'Oracle documents the endpoint under the domain <code>oci.customer-oci.com</code>. The app builds the earlier <code>oraclecloud.com</code> form of the same address, which Oracle still serves.',
  ],
  fixes: [
    {
      problem: 'Bucket not found, though it exists',
      fix: 'The bucket is outside the compartment designated for the S3 API. Either create the bucket there, or have an administrator designate its compartment for the S3 Compatibility API.',
    },
    {
      problem: 'Couldn’t reach the server',
      fix: 'The namespace is wrong. Copy it from the Tenancy details page or from a bucket’s details: it is not the tenancy name.',
    },
    {
      problem: 'Access key not recognised',
      fix: 'Copy the access key from the Customer secret keys list of your profile. The key’s OCID, your user OCID and an API signing key fingerprint all look plausible and are all wrong.',
    },
    {
      problem: 'Wrong region',
      fix: 'The region in the endpoint must be the bucket’s own. OCI signatures made for <code>us-east-1</code> or with an empty region only reach the tenancy’s home region.',
    },
  ],
  faq: [
    {
      q: 'Does OCI Object Storage work with S3 clients?',
      a: 'Yes. OCI has an Amazon S3 Compatibility API with one endpoint per region. Universal S3 Client builds it from your namespace and region, and signs requests with a Customer Secret Key.',
    },
    {
      q: 'What is a Customer Secret Key?',
      a: 'OCI’s name for S3-style credentials: an access key and a secret key generated under My Profile → Customer secret keys. They are separate from the API signing keys used by the OCI CLI and SDKs.',
    },
    {
      q: 'Where do I find my Object Storage namespace?',
      a: 'On the Tenancy details page of the OCI Console, and in the details of any bucket. It is a short auto-generated string, part of the S3 endpoint, and it is the same in every region.',
    },
    {
      q: 'Why can’t my S3 client see a bucket that exists?',
      a: 'The S3 Compatibility API only works in the compartment designated for it, the root compartment unless an administrator changed it. A bucket in another compartment does not exist as far as S3 clients are concerned.',
    },
    {
      q: 'Is there a free OCI Object Storage app for iPhone?',
      a: 'Universal S3 Client is free and open source, and opens OCI buckets from iPhone, iPad and Mac: it browses, uploads, renames, deletes, previews text and image files and shares presigned links.',
    },
    {
      q: 'How much egress is free on OCI?',
      a: 'In December 2026, the first 10 TB of outbound data transfer per month are free, which is far more than the other large clouds offer. Beyond that the price starts at $0.0085 per GB in North America and Europe.',
    },
  ],
  related: ['ibm-cloud', 'aws-s3', 'google-cloud-storage'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'Amazon S3 Compatibility API',
      url: 'https://docs.oracle.com/en-us/iaas/Content/Object/Tasks/s3compatibleapi.htm',
    },
    {
      label: 'Creating a Customer Secret Key',
      url: 'https://docs.oracle.com/en-us/iaas/Content/Identity/access/to_create_a_Customer_Secret_key.htm',
    },
    { label: 'Oracle Cloud price list', url: 'https://www.oracle.com/cloud/price-list/' },
  ],
  group: 'hyperscaler',
};
