// Which provider pages a blog post sends its readers to (the block under each post).
// A post without an entry shows every provider.
export const guideProviders: Record<string, string[]> = {
  's3-presigned-urls': ['aws-s3', 'cloudflare-r2', 'backblaze-b2', 'wasabi', 'google-cloud-storage', 'minio'],
  's3-connection-errors': ['aws-s3', 'cloudflare-r2', 'backblaze-b2', 'google-cloud-storage', 'ibm-cloud', 'minio'],
  's3-best-practices': ['aws-s3', 'cloudflare-r2', 'backblaze-b2', 'wasabi', 'hetzner', 'scaleway'],
  'host-static-website-s3-cloudfront': ['aws-s3', 'cloudflare-r2'],
};
