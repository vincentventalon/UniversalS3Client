import type { Provider } from '../providers';

export const minio: Provider = {
  slug: 'minio',
  name: 'MinIO',
  short: 'MinIO',
  appName: 'MinIO',
  tagline: 'Your own S3 server. The same entry connects any other self-hosted or S3-compatible endpoint.',
  metaDescription:
    'Free, open-source MinIO client for iPhone, iPad and Mac. Connect to a self-hosted S3 server by its address: browse a bucket, upload files, share presigned links.',
  overview: [
    'MinIO is the server most people mean when they say “self-hosted S3”: a single binary that exposes the S3 API on your own machine, NAS or cluster. An S3 client connects to it like to any cloud provider, with a server address, an access key and a secret key.',
    'The project changed status in 2026. The open-source <code>minio/minio</code> repository was archived in April and is no longer maintained; MinIO’s successor product, AIStor, is proprietary, with a free single-node edition. Existing servers keep working, and the app doesn’t care which edition answers: it speaks plain S3.',
    'In the app, the MinIO entry is also the generic one, described as “Self-hosted or any S3-compatible server”. It takes a host name, with a port if needed, and an optional region, so it connects to any S3 endpoint that has no entry of its own.',
  ],
  endpoint: 'https://{your-server}:9000',
  signingRegion: 'us-east-1 unless the server was configured with another region',
  regions: 'Wherever you run it: a server, a NAS, a Kubernetes cluster',
  appRegions:
    'No list. The <strong>Region</strong> field is optional: leave it empty for a default MinIO, or type the value of <code>MINIO_SITE_REGION</code> if you set one.',
  storage: 'The cost of your own disks',
  egress: 'The cost of your own bandwidth',
  pricing: [
    { label: 'software', value: 'The community edition is AGPLv3 and free to run. It is no longer updated.' },
    { label: 'AIStor', value: 'Free edition limited to a single node; Enterprise on quote' },
  ],
  pricingUrl: 'https://www.min.io/pricing',
  highlights: ['Your hardware, your data', 'No per-gigabyte or egress bill', 'The generic entry for any S3 server'],
  consoleUrl: 'https://github.com/minio/minio',
  consoleName: 'MinIO repository',
  keySteps: [
    'Make sure the server answers over <strong>HTTPS</strong> with a certificate your device trusts (see below).',
    'Create an access key for the app with the <code>mc</code> client, attached to a user and limited by a policy. The command is below.',
    'Copy the access key and the secret key it prints.',
    'Note the address of the S3 API: by default port <strong>9000</strong>. The web console listens on another port and is not what the app connects to.',
  ],
  keyScope:
    'An access key inherits the policies of its user, and can carry a narrower policy of its own. Don’t give the app the root credentials: create a user with a policy limited to one bucket, then an access key for that user. Recent community releases removed the administration screens from the web console, so <code>mc</code> is the reliable way to do it.',
  keyExample: {
    title: 'Create an access key with mc',
    code: `mc alias set myminio https://minio.example.com:9000 ADMIN_USER ADMIN_PASSWORD
mc admin accesskey create myminio/ app-user \\
  --name "Universal S3 Client" \\
  --policy ./one-bucket-policy.json`,
  },
  connect: [
    { label: 'Provider', value: 'MinIO' },
    { label: 'Server', value: 'Host name and port of the S3 API, for example minio.example.com:9000' },
    { label: 'Region (optional)', value: 'Empty, unless the server has a custom region' },
    { label: 'Bucket', value: 'The bucket name' },
    { label: 'Access key', value: 'The access key' },
    { label: 'Secret key', value: 'The secret key' },
  ],
  cli: `export AWS_ACCESS_KEY_ID=<access key>
export AWS_SECRET_ACCESS_KEY=<secret key>
aws s3 ls s3://my-bucket \\
  --endpoint-url https://minio.example.com:9000`,
  compat: [
    { feature: 'Versioning', support: 'yes', note: 'Per bucket, up to 10,000 versions per object by default.' },
    { feature: 'Presigned URLs', support: 'yes', note: 'Signed for the address the client uses.' },
    {
      feature: 'Multipart upload',
      support: 'yes',
      note: 'Parts of at least 5 MiB, up to 10,000 parts, objects up to 50 TiB.',
    },
    { feature: 'Bucket policies', support: 'yes', note: 'AWS policy syntax, for anonymous access.' },
    { feature: 'ACLs', support: 'no', note: 'Bucket and object ACLs are not implemented. Use policies.' },
    {
      feature: 'CORS',
      support: 'partial',
      note: 'Enabled for every origin by default; the per-bucket CORS API is not implemented in the community edition.',
    },
    {
      feature: 'Static website, logging, analytics',
      support: 'no',
      note: 'Not implemented.',
    },
  ],
  quirks: [
    'The app connects over <strong>HTTPS only</strong>. A server reachable on plain <code>http://</code> must first get TLS, with Let’s Encrypt or a reverse proxy such as Caddy, nginx or Traefik.',
    'iOS refuses certificates it doesn’t trust. A self-signed certificate works only once its authority is installed and trusted on the device.',
    'Enter the address of the <strong>S3 API</strong> (port 9000 by default), not the web console’s. If a reverse proxy puts the API on port 443, no port is needed.',
    'A presigned link contains the address you typed. A link made with a private address (192.168.x.x, a VPN name) only opens for people on that network.',
  ],
  fixes: [
    {
      problem: 'Couldn’t reach the server',
      fix: 'Usually TLS: the server is plain HTTP, or its certificate isn’t trusted by iOS. Open <code>https://your-server:9000/minio/health/live</code> in Safari on the same device: if Safari complains, the app will too.',
    },
    {
      problem: 'Unexpected answer',
      fix: 'The app reached something that isn’t the S3 API, most often the web console or the proxy’s default page. Check the port.',
    },
    {
      problem: 'Wrong secret key behind a reverse proxy',
      fix: 'The proxy rewrites the <code>Host</code> header, which breaks the signature. Configure it to pass the original host through (<code>proxy_set_header Host $http_host</code> in nginx).',
    },
    {
      problem: 'Access denied',
      fix: 'The key’s policy doesn’t allow listing this bucket. It needs <code>s3:ListBucket</code> on the bucket and the object actions on <code>bucket/*</code>.',
    },
  ],
  faq: [
    {
      q: 'Is there an iPhone client for MinIO?',
      a: 'Yes. Universal S3 Client connects to a MinIO server over its S3 API. Enter the server address, a bucket and an access key, and browse it from iPhone, iPad or Mac. It is free and open source.',
    },
    {
      q: 'Why can’t the app reach my MinIO server?',
      a: 'Most often because of TLS. The app only connects over HTTPS and iOS only accepts certificates it trusts, so a plain HTTP or self-signed server is refused. Put the server behind a proper certificate and it connects.',
    },
    {
      q: 'Which port do I use, 9000 or 9001?',
      a: 'The port of the S3 API, 9000 by default. The other port serves the web console, which the app does not use. Behind a reverse proxy on port 443 you can leave the port out.',
    },
    {
      q: 'Does this work with MinIO on a NAS or a home server?',
      a: 'Yes, provided the S3 API is reachable from your device over HTTPS with a trusted certificate: on the local network, through a VPN such as Tailscale or WireGuard, or published through a reverse proxy.',
    },
    {
      q: 'Can I connect other S3 servers with the MinIO entry?',
      a: 'Yes. It is the app’s generic entry: it takes any host name and port, and an optional region. Use it for self-hosted servers and for cloud endpoints or regions that have no entry in the provider list.',
    },
    {
      q: 'Is MinIO still maintained?',
      a: 'The open-source minio/minio repository was archived in April 2026 and receives no more updates. MinIO now develops AIStor, a proprietary product with a free single-node edition. Servers already running continue to work with S3 clients.',
    },
  ],
  related: ['hetzner', 'cloudflare-r2', 'backblaze-b2'],
  guides: ['s3-connection-errors', 's3-presigned-urls', 's3-best-practices'],
  docs: [
    { label: 'minio/minio on GitHub (archived)', url: 'https://github.com/minio/minio' },
    { label: 'AIStor S3 API compatibility', url: 'https://docs.min.io/aistor/developers/s3-api-compatibility/' },
    { label: 'MinIO pricing', url: 'https://www.min.io/pricing' },
  ],
  group: 'selfhosted',
};
