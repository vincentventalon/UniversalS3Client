---
publishDate: 2026-12-25T00:00:00Z
author: Vincent Ventalon
title: 'S3 Connection Errors Explained: SignatureDoesNotMatch, AccessDenied, InvalidAccessKeyId'
excerpt: 'What each S3 error code really means and what to check first, on AWS and on S3-compatible providers: wrong key, wrong secret, wrong region, wrong endpoint, missing permission, and the checksum change that broke uploads in 2025.'
tags:
  - s3
  - troubleshooting
  - errors
  - s3-compatible
  - tutorial
metadata:
  title: 'S3 Errors Explained: SignatureDoesNotMatch, AccessDenied & More'
  description: 'Fix S3 errors fast: InvalidAccessKeyId, SignatureDoesNotMatch, AccessDenied, NoSuchBucket, wrong region and checksum failures, provider by provider.'
  canonical: https://universals3client.com/blog/s3-connection-errors
---

An S3 client needs four things to be right at the same time: the endpoint, the region, the access key and the secret key. When one is wrong, the server answers with a short XML error whose `<Code>` says which one, if you know how to read it. This guide goes through the codes you will actually meet, on Amazon S3 and on S3-compatible services, with the first thing to check for each.

## The errors at a glance

| Error code                                          | HTTP     | What the server is telling you                                | Check first                                                              |
| --------------------------------------------------- | -------- | ------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `InvalidAccessKeyId`                                | 403      | "I don't know this access key."                               | The key belongs to this provider, account and endpoint, and still exists |
| `SignatureDoesNotMatch`                             | 403      | "I know the key, but the signature is wrong."                 | The secret key, character by character                                   |
| `AccessDenied`                                      | 403      | "Key and signature are fine. You are not allowed to do this." | The policy attached to the key                                           |
| `NoSuchBucket`                                      | 404      | "No bucket with that name here."                              | The bucket name, then the region or endpoint                             |
| `PermanentRedirect`, `AuthorizationHeaderMalformed` | 301, 400 | "This bucket lives in another region."                        | The region you signed for                                                |
| `RequestTimeTooSkewed`                              | 403      | "Your clock is off."                                          | The device's date and time                                               |
| `SlowDown`, `503`, `429`                            | 503, 429 | "Too many requests."                                          | Request rate, retries with backoff                                       |

The first three all come back as `403`, which is why reading the code matters more than reading the status.

## InvalidAccessKeyId: the key is unknown here

The server could not find the access key ID at all. The secret hasn't even been looked at yet. Typical causes:

- **The wrong kind of credential.** Every provider has several things that look like keys, and only one of them is an S3 access key. A Cloudflare API token, a DigitalOcean personal access token, a Google service-account key ID, an IBM `apikey`, a Backblaze master application key: none of them works.
- **The wrong endpoint.** A valid key sent to another provider, another account or, on some services, another region is unknown there. Backblaze B2 keys only exist in the region of their account; IDrive e2 and Linode keys are created for specific regions.
- **A deleted or deactivated key.** Check its status in the console.
- **A copy mistake.** A missing first or last character.

## SignatureDoesNotMatch: the secret, or something in between

The server recomputed the signature with the secret it has on file and got a different result. In order of likelihood:

1. **The secret key is wrong.** Truncated, pasted with a trailing space or a line break, or belonging to another access key. Most providers show the secret once: if in doubt, create a new key pair.
2. **Something modified the request on the way.** A reverse proxy in front of a self-hosted server that rewrites the `Host` header is the classic case with [MinIO](/gui/minio): the client signs for `minio.example.com`, the server receives `localhost:9000`. Configure the proxy to pass the original host through.
3. **The tool adds headers the service doesn't expect.** See the checksum section below: on some S3-compatible services, a recent AWS SDK produces `SignatureDoesNotMatch` on uploads only.
4. **A presigned URL was altered.** The host, path and query string are all signed. Details in [S3 presigned URLs](/blog/s3-presigned-urls).

## AccessDenied: allowed in, not allowed to do that

Authentication succeeded. Authorization did not. On AWS, walk through these in order:

- **The two-resource rule.** `s3:ListBucket` applies to the bucket (`arn:aws:s3:::my-bucket`), while `s3:GetObject`, `s3:PutObject` and `s3:DeleteObject` apply to objects (`arn:aws:s3:::my-bucket/*`). A policy that puts everything on one of the two ARNs fails either on listing or on reading. The correct policy is in [S3 bucket best practices](/blog/s3-best-practices).
- **The policy targets another bucket**, or a prefix that doesn't include the object.
- **An explicit deny somewhere**: a bucket policy condition (TLS only, an IP range, a VPC endpoint), or an organisation-level policy. A deny always wins over an allow.
- **KMS.** If objects are encrypted with SSE-KMS, the key also needs `kms:Decrypt` (and `kms:GenerateDataKey` to upload) on that KMS key.
- **Another account owns the bucket.** Cross-account access needs both an IAM policy on your side and a bucket policy on theirs.

One detail saves a lot of time: S3 answers `AccessDenied` instead of `NoSuchKey` for a missing object when the key lacks `s3:ListBucket`. So a 403 on a file you believe exists may simply mean it doesn't.

On other providers the same code means the equivalent thing: the token or key is limited to other buckets, or is read-only and you are writing.

## NoSuchBucket: right name, wrong place

After the obvious typo, the cause is almost always location. On AWS, bucket names are global, so a wrong region produces a redirect instead (next section). On most S3-compatible services a bucket exists **only on the endpoint of its region**, and anywhere else it is simply not found:

- [Wasabi](/gui/wasabi), [Scaleway](/gui/scaleway), [Hetzner](/gui/hetzner), [DigitalOcean Spaces](/gui/digitalocean-spaces): one endpoint per region.
- [IBM Cloud](/gui/ibm-cloud): regional and cross-region buckets are on different endpoints.
- [Cloudflare R2](/gui/cloudflare-r2): a bucket created in a jurisdiction (EU, FedRAMP) only answers on the jurisdiction endpoint.
- [Oracle Cloud](/gui/oracle-cloud): the S3 API only sees the compartment designated for it.
- [Scaleway](/gui/scaleway): a key sees the buckets of its preferred Project.
- [Vultr](/gui/vultr): a bucket belongs to one subscription, hence to one hostname.

## PermanentRedirect and AuthorizationHeaderMalformed: wrong region on AWS

A request signed for `us-east-1` and sent to a bucket in `eu-west-3` gets one of these. The good news is that the error names the right region:

```xml
<Error>
  <Code>AuthorizationHeaderMalformed</Code>
  <Message>The authorization header is malformed; the region 'us-east-1' is wrong; expecting 'eu-west-3'</Message>
  <Region>eu-west-3</Region>
</Error>
```

Set the region to the one in the message. To find a bucket's region without the console: `aws s3api get-bucket-location --bucket my-bucket`.

Some providers don't have this problem because they ignore the region or accept a fixed one: Cloudflare R2 expects `auto`, Google Cloud Storage accepts any string, Vultr ignores it.

## RequestTimeTooSkewed: the clock

Signed requests carry a timestamp, and S3 refuses those more than 15 minutes away from its own time. It happens on virtual machines that were suspended, containers with a drifting host, and devices where the date was set by hand. Turn automatic time on.

## Upload failures since 2025: the checksum change

If uploads to an S3-compatible provider started failing after you updated a tool, this is probably why. Since January 2025 (AWS CLI 2.23, boto3 1.36, and the matching releases of the other SDKs), AWS tools add a CRC checksum to every upload and expect one on downloads. Amazon S3 handles it. Not every S3-compatible service does, and the symptoms vary: `SignatureDoesNotMatch`, `MissingContentLength`, `NotImplemented`, or an error that mentions an `x-amz-checksum` or `x-amz-sdk-checksum-algorithm` header. Listing and downloading keep working, which makes it confusing.

The fix is to ask the tool to send checksums only when an operation requires them. In `~/.aws/config`:

```ini
[default]
request_checksum_calculation = when_required
response_checksum_validation = when_required
```

Or as environment variables:

```bash
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required
export AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
```

Where the providers stand, according to their own documentation in December 2026:

- [Linode](/gui/linode): states that these data-integrity protections are not supported, and that the setting above may not cover every command.
- [Wasabi](/gui/wasabi): rejects the CRC64NVME default of recent AWS CLI versions and tells you to force CRC32.
- [Scaleway](/gui/scaleway): accepts CRC32, CRC32C, CRC64NVME, SHA-1 and SHA-256.
- [Cloudflare R2](/gui/cloudflare-r2): supports CRC32, CRC32C, SHA-1, SHA-256 and full-object CRC64NVME.
- [Oracle Cloud](/gui/oracle-cloud): accepts the checksum trailers on uploads.

## Could not connect at all

No XML, no status code: the request never reached an S3 server.

- **The hostname is wrong.** A typo, or a pattern that doesn't apply: [Vultr](/gui/vultr) hostnames carry a cluster number (`ewr1.vultrobjects.com`), [IDrive e2](/gui/idrive-e2) endpoints are specific to your account, an [Oracle Cloud](/gui/oracle-cloud) endpoint starts with your tenancy's namespace.
- **TLS fails.** A self-hosted server on plain HTTP or with a self-signed certificate. Browsers warn; mobile operating systems and most SDKs refuse.
- **You reached something that is not S3.** A web console port (MinIO's console instead of its API port), or a proxy's default page. The response is HTML, and the client complains that it can't parse it.

## A method that works every time

When the cause isn't obvious, reproduce the problem with the AWS CLI, which shows everything:

```bash
export AWS_ACCESS_KEY_ID=...
export AWS_SECRET_ACCESS_KEY=...

# 1. Can I list the bucket? Tests endpoint, region, key, secret and s3:ListBucket.
aws s3 ls s3://my-bucket --endpoint-url https://<endpoint> --region <region>

# 2. Can I read one object? Tests s3:GetObject.
aws s3 cp s3://my-bucket/path/to/file - --endpoint-url https://<endpoint> --region <region> | head -c 100

# 3. Still unclear? The raw request and the XML error are in the debug output.
aws s3 ls s3://my-bucket --endpoint-url https://<endpoint> --region <region> --debug 2>&1 | grep -A5 '<Error>'
```

On AWS itself, `aws sts get-caller-identity` tells you which user or role the keys belong to, which settles the "am I using the key I think I am" question in one line. (Drop `--endpoint-url` for AWS.)

Then change one thing at a time. If step 1 fails with `InvalidAccessKeyId`, it is the key or the endpoint. With `SignatureDoesNotMatch`, the secret. With `AccessDenied`, the policy. If step 1 passes and step 2 fails, the policy covers the bucket and not its objects.

## The usual mistake, provider by provider

| Provider                                          | What people get wrong most often                                            |
| ------------------------------------------------- | --------------------------------------------------------------------------- |
| [AWS S3](/gui/aws-s3)                             | The region, and policies that put bucket and object actions on the same ARN |
| [Cloudflare R2](/gui/cloudflare-r2)               | Using a Cloudflare API token instead of the S3 key pair of an R2 API token  |
| [Backblaze B2](/gui/backblaze-b2)                 | Using the master application key, which the S3 API refuses                  |
| [Wasabi](/gui/wasabi)                             | The endpoint of another region than the bucket's                            |
| [Hetzner](/gui/hetzner)                           | A key from another project, or the wrong location                           |
| [DigitalOcean Spaces](/gui/digitalocean-spaces)   | A personal access token instead of a Spaces access key                      |
| [Scaleway](/gui/scaleway)                         | A key whose preferred Project isn't the bucket's                            |
| [Google Cloud Storage](/gui/google-cloud-storage) | A service-account JSON key instead of an HMAC key                           |
| [Oracle Cloud](/gui/oracle-cloud)                 | An API signing key instead of a Customer Secret Key, or a wrong namespace   |
| [IBM Cloud](/gui/ibm-cloud)                       | A credential created without "Include HMAC Credential"                      |
| [Vultr](/gui/vultr)                               | A hostname without its cluster number                                       |
| [Linode](/gui/linode)                             | A key not created for the bucket's region                                   |
| [IDrive e2](/gui/idrive-e2)                       | An endpoint typed from memory instead of copied from the dashboard          |
| [MinIO](/gui/minio)                               | Plain HTTP, a self-signed certificate, or the console port                  |

## What a good client should tell you

Raw S3 errors are precise but terse, and many tools hide them behind "connection failed". [Universal S3 Client](/) tests a connection before saving it and translates the answer: _Access key not recognised_ for `InvalidAccessKeyId`, _Wrong secret key_ for `SignatureDoesNotMatch`, _Wrong region_ with the region the server expects, _Bucket not found_, _Access denied_, and _Unexpected answer_ when the address replies with something that isn't S3. When the error doesn't point at one field, the raw code is shown under the message, for the cases this guide is about.
