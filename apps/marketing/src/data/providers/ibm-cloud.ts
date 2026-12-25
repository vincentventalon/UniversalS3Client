import type { Provider } from '../providers';

export const ibmCloud: Provider = {
  slug: 'ibm-cloud',
  name: 'IBM Cloud Object Storage',
  short: 'IBM COS',
  appName: 'IBM',
  tagline: 'Regional and cross-region object storage, with an S3 API and HMAC credentials.',
  metaDescription:
    'Free, open-source IBM Cloud Object Storage client for iPhone, iPad and Mac. Browse, upload, share presigned links. Setup guide: HMAC credentials.',
  overview: [
    'IBM Cloud Object Storage (COS) implements a subset of the S3 API. A bucket is created in a <strong>location</strong>, which is either a region (us-south, eu-de…), a cross-region area (us, eu, ap) that spreads the data over several data centres, or a single data centre. Each location has its own endpoint, <code>s3.&lt;location&gt;.cloud-object-storage.appdomain.cloud</code>.',
    'IBM’s native authentication is an IAM API key, which S3 clients cannot use. What they need is an <strong>HMAC credential</strong>: an access key ID and a secret access key that exist only if you ask for them when creating a service credential. Missing that switch is the usual stumbling block.',
  ],
  endpoint: 'https://s3.{location}.cloud-object-storage.appdomain.cloud',
  signingRegion: 'The bucket’s location, for example eu-de (IBM accepts other values too)',
  regions:
    '22 locations: 13 regions (us-south, us-east, eu-gb, eu-de, eu-es, au-syd, jp-tok, jp-osa, ca-tor, ca-mon, br-sao, in-che, in-mum), 3 cross-region areas (us, eu, ap) and 6 single data centres',
  appRegions:
    'The region list has the three cross-region areas and six regions: us-south, us-east, eu-gb, eu-de, jp-tok and au-syd. For another location (eu-es, ca-tor, br-sao, a single data centre…), choose <strong>MinIO</strong> (the app’s generic S3 entry) and enter <code>s3.&lt;location&gt;.cloud-object-storage.appdomain.cloud</code> as the server.',
  storage: '$0.023 per GB-month (Standard, us-south)',
  egress: '$0.09 per GB',
  pricing: [
    { label: 'requests', value: 'Class A $0.0052 per 1,000 · Class B $0.0042 per 10,000' },
    { label: 'minimums', value: 'No minimum fee on pay-as-you-go' },
    {
      label: 'free allowance',
      value:
        'Smart Tier only, for up to 12 months: 5 GB of storage, 2,000 Class A and 20,000 Class B requests, 5 GB of egress',
    },
  ],
  pricingUrl: 'https://cloud.ibm.com/docs/cloud-object-storage?topic=cloud-object-storage-billing',
  highlights: [
    'Cross-region buckets spread over several data centres',
    'Standard, Vault, Cold Vault and Smart Tier classes',
    'IAM policies per bucket',
  ],
  consoleUrl: 'https://cloud.ibm.com/objectstorage',
  consoleName: 'IBM Cloud console',
  keySteps: [
    'Open your Cloud Object Storage instance in the IBM Cloud console and go to <strong>Service credentials</strong>.',
    'Click <strong>New credential</strong>, pick a role (Writer for read and write), and switch <strong>Include HMAC Credential</strong> to On.',
    'Click <strong>Add</strong>, then expand the credential. Under <code>cos_hmac_keys</code>, copy <code>access_key_id</code> and <code>secret_access_key</code>.',
    'Note the <strong>location</strong> of your bucket, shown in the bucket list: it decides the endpoint.',
  ],
  keyScope:
    'A service credential applies to the whole storage instance by default. To limit it to one bucket, or to read-only, edit the IAM access policy of the Service ID behind the credential. Unlike most providers, IBM lets you view the credential again later.',
  connect: [
    { label: 'Provider', value: 'IBM' },
    { label: 'Region', value: 'The bucket’s location: a cross-region area (us, eu, ap) or a region such as eu-de' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'access_key_id, from cos_hmac_keys' },
    { label: 'Secret key', value: 'secret_access_key, from cos_hmac_keys' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access_key_id>
export AWS_SECRET_ACCESS_KEY=<secret_access_key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://s3.eu-de.cloud-object-storage.appdomain.cloud \\
  --region eu-de`,
  compat: [
    { feature: 'Versioning', support: 'yes', note: 'Per bucket.' },
    { feature: 'Lifecycle rules', support: 'partial', note: 'Expiry rules, and archive transitions.' },
    { feature: 'Object Lock', support: 'partial', note: 'In supported locations only.' },
    {
      feature: 'Presigned URLs',
      support: 'yes',
      note: 'IBM does not enforce the 7-day maximum that AWS has.',
    },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of 5 MB to 5 GB, up to 10,000 parts, objects up to 10 TB.',
    },
    { feature: 'ACLs', support: 'yes', note: 'Object ACL calls exist; IAM is the recommended model.' },
    { feature: 'CORS', support: 'yes', note: 'Per bucket.' },
    {
      feature: 'Server-side encryption',
      support: 'yes',
      note: 'SSE-C, or keys managed in Key Protect.',
    },
  ],
  quirks: [
    'A service credential created without <strong>Include HMAC Credential</strong> only contains an IAM API key, which no S3 client can use. Create a new credential with the switch on.',
    'Use the endpoint of the bucket’s own location. A bucket in <code>eu-de</code> does not answer on the <code>eu</code> cross-region endpoint, and the reverse is true as well.',
    'The storage class (Standard, Vault, Cold Vault, Smart Tier) is chosen when the bucket is created. S3 clients read and write objects the same way whatever the class.',
    'The <code>private</code> and <code>direct</code> endpoints only work from inside IBM Cloud. From a phone or a laptop, use the public one.',
  ],
  fixes: [
    {
      problem: 'There is no access_key_id in my credential',
      fix: 'The credential was created without HMAC. Create a new one and turn <strong>Include HMAC Credential</strong> on: the keys then appear under <code>cos_hmac_keys</code>.',
    },
    {
      problem: 'Bucket not found',
      fix: 'The location is wrong. Cross-region (<code>us</code>, <code>eu</code>, <code>ap</code>) and regional (<code>us-south</code>, <code>eu-de</code>…) buckets live on different endpoints: check the Location column of the bucket list.',
    },
    {
      problem: 'Access denied',
      fix: 'The Service ID’s role doesn’t cover the action: Reader can list and download, Writer can also upload and delete. Check its access policy in IAM → Service IDs.',
    },
    {
      problem: 'Access key not recognised',
      fix: 'The <code>apikey</code> value of the credential was used as the access key. S3 clients need <code>access_key_id</code> and <code>secret_access_key</code>, not the API key.',
    },
  ],
  faq: [
    {
      q: 'How do I get S3 credentials for IBM Cloud Object Storage?',
      a: 'Create a service credential on your Object Storage instance with “Include HMAC Credential” switched on. The credential then contains cos_hmac_keys, with an access_key_id and a secret_access_key that any S3 client accepts.',
    },
    {
      q: 'What is the difference between regional and cross-region buckets?',
      a: 'A regional bucket keeps its data in one region, such as us-south or eu-de. A cross-region bucket (us, eu, ap) spreads it over several data centres of that area for resilience. Each kind has its own S3 endpoint.',
    },
    {
      q: 'Can I browse IBM COS buckets from an iPhone?',
      a: 'Yes. Universal S3 Client opens a bucket, lists and searches its files, uploads with a progress bar, previews images and text files and shares presigned links, on iPhone, iPad and Mac. It is free and open source.',
    },
    {
      q: 'Can I limit the credential to a single bucket?',
      a: 'Yes, in IAM. A service credential is tied to a Service ID; edit that Service ID’s access policy so that its role applies to one bucket instead of the whole instance.',
    },
    {
      q: 'Does the app care about the storage class?',
      a: 'No. Standard, Vault, Cold Vault and Smart Tier buckets all answer the same S3 calls. The class is chosen at bucket creation in the IBM console and changes the bill, not how clients connect.',
    },
    {
      q: 'Which endpoint should I use from outside IBM Cloud?',
      a: 'The public one: s3.<location>.cloud-object-storage.appdomain.cloud. The private and direct endpoints are reachable only from IBM’s own network.',
    },
  ],
  related: ['oracle-cloud', 'aws-s3', 'google-cloud-storage'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    {
      label: 'S3 API compatibility',
      url: 'https://cloud.ibm.com/docs/cloud-object-storage?topic=cloud-object-storage-compatibility-api',
    },
    {
      label: 'Service credentials and HMAC keys',
      url: 'https://cloud.ibm.com/docs/cloud-object-storage?topic=cloud-object-storage-service-credentials',
    },
    {
      label: 'Endpoints and storage locations',
      url: 'https://cloud.ibm.com/docs/cloud-object-storage?topic=cloud-object-storage-endpoints',
    },
  ],
  group: 'hyperscaler',
};
