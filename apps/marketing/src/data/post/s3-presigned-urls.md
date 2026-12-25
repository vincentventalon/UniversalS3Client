---
publishDate: 2026-12-25T00:00:00Z
author: Vincent Ventalon
title: 'S3 Presigned URLs: How They Work, Expiry Limits and Security'
excerpt: 'A presigned URL lets anyone download one private S3 object until the link expires. How the signature works, how to create one, the 7-day limit and its exceptions, and what to check when a link returns 403.'
tags:
  - s3
  - presigned-urls
  - security
  - sharing
  - tutorial
metadata:
  title: 'S3 Presigned URLs Explained: Create, Expiry Limits, Security'
  description: 'How S3 presigned URLs work, how to create one with the CLI, an SDK or a phone, the 7-day expiry limit per provider, how to revoke a link and how to fix a 403.'
  canonical: https://universals3client.com/blog/s3-presigned-urls
---

A presigned URL is the answer to a simple problem: the bucket is private, and one person needs one file. Instead of making the object public or creating an account for that person, you hand out a link that proves, by itself, that someone with access agreed to this download. The link works for anyone who has it, for one object, until it expires.

This guide explains what is inside such a link, how to create one, how long it can live on Amazon S3 and on S3-compatible providers, and what to check when it answers `403`.

## What a presigned URL contains

It is an ordinary object URL with the authentication moved into the query string:

```text
https://my-bucket.s3.eu-west-3.amazonaws.com/reports/2026-q4.pdf
  ?X-Amz-Algorithm=AWS4-HMAC-SHA256
  &X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20261225%2Feu-west-3%2Fs3%2Faws4_request
  &X-Amz-Date=20261225T093000Z
  &X-Amz-Expires=86400
  &X-Amz-SignedHeaders=host
  &X-Amz-Signature=5d672d79c15b13162d9279b0855cfba6789a8edb4c82c400e06b5924a6f2b5d7
```

- `X-Amz-Credential` names the access key that signed, the date, the region and the service.
- `X-Amz-Date` and `X-Amz-Expires` set the validity window: here 86,400 seconds, one day, from 09:30 UTC.
- `X-Amz-SignedHeaders` lists the request headers covered by the signature, at least `host`.
- `X-Amz-Signature` is an HMAC computed from all of the above, the HTTP method and the object path, with the **secret key**.

Two consequences follow, and they explain most of the behaviour of presigned URLs:

1. **Creating one is offline arithmetic.** No request is sent to S3. The storage service only learns that the link exists when someone uses it, and it then recomputes the signature with the secret it holds.
2. **Nothing can be changed.** Edit the path, the expiry, the host or the method and the signature no longer matches. A link for `GET /reports/2026-q4.pdf` cannot be turned into a link for another file, or into an upload.

The secret key never appears in the URL. The access key ID does, which is harmless: it is an identifier, not a credential.

## How to create one

### With the AWS CLI

```bash
aws s3 presign s3://my-bucket/reports/2026-q4.pdf --expires-in 86400
```

`--expires-in` is in seconds and defaults to 3,600. For an S3-compatible provider, add its endpoint and the region it expects:

```bash
aws s3 presign s3://my-bucket/reports/2026-q4.pdf \
  --endpoint-url https://<account-id>.r2.cloudflarestorage.com \
  --region auto \
  --expires-in 86400
```

### With an SDK

Python, with boto3:

```python
import boto3

s3 = boto3.client("s3", region_name="eu-west-3")
url = s3.generate_presigned_url(
    "get_object",
    Params={"Bucket": "my-bucket", "Key": "reports/2026-q4.pdf"},
    ExpiresIn=86400,
)
```

JavaScript, with the AWS SDK v3:

```js
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({ region: 'eu-west-3' });
const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket: 'my-bucket', Key: 'reports/2026-q4.pdf' }), {
  expiresIn: 86400,
});
```

Both accept extra parameters that become part of the signed link. The most useful is `ResponseContentDisposition`: set it to `attachment; filename="report.pdf"` and the browser downloads the file under that name instead of displaying it.

### From a phone

On iPhone, iPad or Mac, [Universal S3 Client](/) does the same computation on the device: open a file, choose how long the link should work (1 hour, 1 day or 7 days), then copy it or send it from the share sheet. It works with every provider the app connects to, since the signature only needs the secret key.

## How long can a presigned URL last?

Signature Version 4 caps `X-Amz-Expires` at **604,800 seconds: seven days**. Ask for more and S3 rejects the request with `AuthorizationQueryParametersError`.

The real limit is often shorter, for a reason that surprises people: **a presigned URL dies with the credentials that signed it.**

| Signed with                                                     | The link stops working                                                                  |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| An IAM user's access key                                        | At its expiry, 7 days at most                                                           |
| Temporary credentials (an IAM role, SSO, an EC2 or Lambda role) | When those credentials expire, often after 1 to 12 hours, whatever expiry you asked for |
| The S3 console's "Share with a presigned URL"                   | After 12 hours at most                                                                  |

So a link created by a Lambda function "for seven days" stops working when the function's role session ends. If you need links that really last a week, sign them with a long-lived key that has read access to that bucket and nothing else.

The S3-compatible providers follow the same model, with small differences:

| Provider                                          | Presigned URL lifetime    | Worth knowing                                                                        |
| ------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------ |
| [AWS S3](/gui/aws-s3)                             | Up to 7 days              | 12 hours from the console; shorter with temporary credentials                        |
| [Cloudflare R2](/gui/cloudflare-r2)               | 1 second to 7 days        | Only on the `r2.cloudflarestorage.com` endpoint, not on a custom domain              |
| [Wasabi](/gui/wasabi)                             | Up to 7 days              | Signed with the key of the root user or of a sub-user                                |
| [Google Cloud Storage](/gui/google-cloud-storage) | Up to 7 days              | Signed with an HMAC key through the interoperability API                             |
| [IBM Cloud Object Storage](/gui/ibm-cloud)        | No 7-day maximum enforced | Signed with HMAC credentials                                                         |
| [MinIO](/gui/minio) and self-hosted servers       | Up to 7 days              | The link contains the address you used: a private address only works on your network |

## Are presigned URLs safe?

A presigned URL is a **bearer token**: whoever holds it can use it. That is the whole point, and the whole risk. In practice:

- **Keep the lifetime short.** An hour for a file someone is waiting for, a day for an e-mail. Seven days is a maximum, not a default.
- **Send it over a private channel.** A link pasted in a public issue tracker, a chat channel with guests or a web page is public for as long as it lives.
- **It grants exactly one thing.** One object, one method. A download link does not list the bucket, read other files or upload.
- **It is logged.** Requests made with it appear in the bucket's access logs under the identity of the key that signed.

### Can a presigned URL be revoked?

Not individually: there is no list of issued links, since issuing one sends nothing to S3. But the signature is checked against the signer's permissions _at the time of the request_, which gives three ways to kill a link early:

1. **Remove the signer's access**: deactivate or delete the access key, or take `s3:GetObject` away from that user. Every link it signed stops working.
2. **Add a deny** to the bucket policy for that object or prefix.
3. **Delete or rename the object.** The link then points at nothing.

This is one more reason to sign shared links with a dedicated key: revoking it doesn't break anything else.

### Restricting who can use a link

A bucket policy condition applies to presigned requests like to any other. You can, for instance, deny every request that doesn't come from an office IP range with `aws:SourceIp`. The link then only works from that network, whoever holds it.

## Presigned uploads

The same mechanism works for `PUT`: a browser or a mobile app can upload straight to the bucket without ever seeing your keys.

```bash
curl -X PUT --upload-file ./photo.jpg "https://my-bucket.s3.eu-west-3.amazonaws.com/uploads/photo.jpg?X-Amz-Algorithm=..."
```

Whatever was signed must be sent identically. If the link was created with a `Content-Type`, the upload must carry the same header, or S3 answers `SignatureDoesNotMatch`. A presigned PUT also can't limit the size of what is uploaded; when that matters, use a presigned POST policy, which has a `content-length-range` condition.

## When the link returns 403

The response body is XML and its `<Code>` tells you which case you are in:

| What you see                          | Cause                                                                                             | Fix                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `AccessDenied`, "Request has expired" | The validity window is over                                                                       | Create a new link                                                     |
| `AccessDenied` on a recent link       | The signer can't read that object, or its temporary credentials expired                           | Check the signer's policy; sign with a long-lived key                 |
| `SignatureDoesNotMatch`               | The URL was altered, truncated by an e-mail client, or opened on another host than the one signed | Copy the whole link; don't swap the domain for a CDN or custom domain |
| `AuthorizationQueryParametersError`   | Expiry above 7 days, or region in the credential doesn't match the bucket                         | Shorten the expiry; sign for the bucket's region                      |
| `InvalidAccessKeyId`                  | The signing key was deleted                                                                       | Sign with an active key                                               |
| `NoSuchKey` (404)                     | The object was deleted or the key is misspelled                                                   | Check the path, including its case                                    |

A frequent variant of the third row: the bucket sits behind a CDN or a custom domain, and someone replaces the S3 host in the link with the nice domain. The host is part of the signature, so the link breaks. CDNs have their own signed-URL systems (CloudFront signed URLs, for example), which are a different mechanism with different keys.

For errors that happen before you even get to share a file, see [S3 connection errors explained](/blog/s3-connection-errors).

## Presigned URL, public bucket or CDN?

- **One file, a few people, a limited time**: a presigned URL.
- **Uploads from a browser or an app**: a presigned PUT or POST.
- **Content that is public for good** (a website, public downloads): a CDN in front of a private bucket, as in [this S3 and CloudFront setup](/blog/host-static-website-s3-cloudfront).
- **A public bucket**: almost never. It exposes everything in it, including what gets added later by mistake. The reasoning is in [S3 bucket best practices](/blog/s3-best-practices).

## Short answers

**Does creating a presigned URL cost anything?** No. Nothing is sent to S3 when the link is made. Each download through the link is billed like a normal `GET`, plus data transfer.

**Can I see the presigned URLs that exist for my bucket?** No. They are not stored anywhere. Only their use shows up, in access logs.

**Does the recipient need an AWS account?** No. The link works in any browser and with `curl`.

**Can one link cover a whole folder?** No. A presigned URL is for one object. To share several files, create one link each, or zip them into one object first.

**Why does my 7-day link stop after a few hours?** It was signed with temporary credentials. The link cannot outlive them.
