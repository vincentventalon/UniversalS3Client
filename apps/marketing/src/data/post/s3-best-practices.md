---
publishDate: 2024-12-19T00:00:00Z
updateDate: 2026-12-25T00:00:00Z
author: Vincent Ventalon
title: 'S3 Bucket Best Practices: Security, Costs and Structure'
excerpt: 'What actually matters when you run S3 buckets: private by default, keys scoped to one bucket, lifecycle rules that stop silent costs, and the settings that differ on R2, B2, Wasabi and other S3-compatible providers.'
tags:
  - s3
  - aws
  - optimization
  - best-practices
metadata:
  ignoreTitleTemplate: true
  title: 'S3 Bucket Best Practices: Security, Costs, Lifecycle (2026)'
  description: 'A practical S3 checklist: private buckets, least-privilege keys, encryption, versioning with lifecycle rules, storage classes and cost traps.'
  canonical: https://universals3client.com/blog/s3-best-practices
---

Most S3 advice is a list of features. This guide is the short list of decisions that prevent the three things that go wrong with buckets: data exposed by accident, a bill that grows without anyone noticing, and files lost to an overwrite or a bad script. It is written for Amazon S3 and says, section by section, what changes on S3-compatible providers such as Cloudflare R2, Backblaze B2 or Wasabi.

## 1. Keep every bucket private

A new S3 bucket is private, and you should leave it that way. Since April 2023, AWS creates buckets with **Block Public Access** enabled and **ACLs disabled** (the "bucket owner enforced" setting). Both defaults are right. Don't turn them off to solve a sharing problem.

There are two clean ways to give someone access to a file without opening the bucket:

- A **presigned URL**: a link that carries its own signature and expiry, valid for at most seven days. It is the right tool for sending one file to one person. See [how presigned URLs work](/blog/s3-presigned-urls).
- A **CDN in front of the bucket**, for content that must be public permanently, such as a website. The bucket stays private and only the CDN can read it. On AWS that is CloudFront with Origin Access Control, described step by step in [hosting a static website on S3 with CloudFront](/blog/host-static-website-s3-cloudfront).

If a bucket policy ever needs `"Principal": "*"`, add a condition next to it (a CloudFront distribution ARN, a VPC endpoint, an IP range). A wildcard principal with no condition is how buckets end up in the news.

## 2. One key per tool, scoped to one bucket

The second most common incident is a leaked access key that could reach everything. The fix costs five minutes: every tool, script and app gets its own key, and that key can touch one bucket.

On AWS, that is an IAM policy with two statements, because listing applies to the bucket and reading or writing applies to the objects in it:

```json
{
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
}
```

Mixing up those two resources is the cause of most `AccessDenied` errors (more in [S3 connection errors explained](/blog/s3-connection-errors)). A few rules that go with it:

- **Never use root account keys.** Delete them if they exist.
- **Prefer roles to long-lived keys** wherever AWS can hand out temporary credentials: EC2 and Lambda roles, and OIDC federation for GitHub Actions or GitLab CI. Long-lived keys are for tools that run outside AWS.
- **Drop `s3:ListAllMyBuckets`** unless a tool really needs the list of buckets. Many don't.
- **Rotate and prune.** IAM shows when each key was last used. A key unused for 90 days should be deleted.

How far a key can be restricted depends on the provider:

| Provider                                          | Finest scope of an S3 key                                                                |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [AWS S3](/gui/aws-s3)                             | IAM policy: bucket, prefix, actions, conditions                                          |
| [Cloudflare R2](/gui/cloudflare-r2)               | API token limited to chosen buckets, read-only or read-write                             |
| [Backblaze B2](/gui/backblaze-b2)                 | Application key limited to one bucket and a prefix, read-only or write-only, with expiry |
| [Wasabi](/gui/wasabi)                             | Sub-user with an IAM-style policy                                                        |
| [DigitalOcean Spaces](/gui/digitalocean-spaces)   | Limited access key, per bucket, read or read/write/delete                                |
| [Linode](/gui/linode)                             | Limited access key, per bucket, read-only or read/write                                  |
| [IDrive e2](/gui/idrive-e2)                       | Key per region and per bucket: read/write, read-only or upload-only                      |
| [Scaleway](/gui/scaleway)                         | IAM application with a policy on one Project, plus bucket policies                       |
| [Google Cloud Storage](/gui/google-cloud-storage) | HMAC key of a service account that has a role on one bucket                              |
| [Oracle Cloud](/gui/oracle-cloud)                 | Customer Secret Key of a user limited by an IAM policy                                   |
| [IBM Cloud](/gui/ibm-cloud)                       | HMAC credential of a Service ID with a per-bucket policy                                 |
| [Hetzner](/gui/hetzner)                           | Per project only: every key reads and writes all buckets of the project                  |
| [Vultr](/gui/vultr)                               | Per subscription only: one key pair, full access                                         |

Where the provider has no per-bucket keys, isolate with what it does have: a separate project or subscription per environment.

## 3. Encryption: on by default, enforce the transport

At rest, there is nothing left to do on AWS: since January 2023 every new object is encrypted with SSE-S3 (AES-256) automatically. Choose **SSE-KMS** only when you need what KMS adds: control over who can use the key, an audit trail of every decryption, or a key you can disable. It comes with a cost per request, which **S3 Bucket Keys** reduce sharply, so enable them whenever you use SSE-KMS.

In transit, S3 accepts plain HTTP unless you forbid it. One statement in the bucket policy closes that door:

```json
{
  "Sid": "DenyInsecureTransport",
  "Effect": "Deny",
  "Principal": "*",
  "Action": "s3:*",
  "Resource": ["arn:aws:s3:::my-bucket", "arn:aws:s3:::my-bucket/*"],
  "Condition": { "Bool": { "aws:SecureTransport": "false" } }
}
```

Most S3-compatible providers encrypt at rest as well and only listen on HTTPS. What varies is the choice of headers: several accept SSE-C (a key you supply with each request) and not SSE-KMS.

## 4. Versioning, always with a lifecycle rule

Versioning is the cheapest protection against the bad day: an overwrite or a delete becomes reversible, because S3 keeps the previous version. Turn it on for any bucket whose content you could not regenerate.

Then give it an exit. With versioning on, a delete only adds a _delete marker_ and every overwritten version is kept, and billed, forever. A versioned bucket without a lifecycle rule is the classic source of a storage bill that only goes up. The rule below keeps old versions for 30 days, removes orphaned delete markers and cleans up abandoned uploads:

```json
{
  "Rules": [
    {
      "ID": "tidy-versions-and-uploads",
      "Status": "Enabled",
      "Filter": {},
      "NoncurrentVersionExpiration": { "NoncurrentDays": 30 },
      "Expiration": { "ExpiredObjectDeleteMarker": true },
      "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
    }
  ]
}
```

The last line deserves its own mention. A multipart upload that is interrupted leaves its parts in the bucket. They are invisible in a normal listing and they are billed. **Every bucket should have an `AbortIncompleteMultipartUpload` rule**, versioned or not.

Versioning is not the same everywhere:

- **Cloudflare R2** has no versioning: a deleted or overwritten object is gone. Keep a second copy of anything precious.
- **Backblaze B2** buckets are always versioned. Deleting a file removes its latest version only, and older versions stay until the bucket's Lifecycle Settings say otherwise.
- **Wasabi** bills each object for at least 90 days, so expiring versions after 30 days saves nothing there.
- **Linode** supports versioning only on its newer endpoint types.

For data that must survive a compromised key, add **Object Lock** on top of versioning: in compliance mode, nobody, root included, can delete a version before its retention date. And remember that versioning lives in the same bucket and the same account: it is undo, not backup. A real backup is a copy somewhere else, with replication to another region or to another provider.

## 5. Know what you are paying for

An S3 bill has four lines, and storage is not always the largest:

- **Storage**, per GB-month, depending on the class.
- **Requests**. On AWS, writes and lists cost about twelve times more than reads. Millions of tiny objects cost more in requests than in storage.
- **Data transfer out**. After the first 100 GB a month, AWS charges around $0.09 per GB. Serving a popular file straight from S3 is the expensive way to do it.
- **Retrieval and early deletion**, on the colder classes.

The storage classes trade a lower price per gigabyte for constraints, and the constraints are where money is lost:

| S3 storage class           | Made for                              | Minimum duration | Other costs                                     |
| -------------------------- | ------------------------------------- | ---------------- | ----------------------------------------------- |
| Standard                   | Data in active use                    | None             | None                                            |
| Intelligent-Tiering        | Unknown or changing access patterns   | None             | Small monitoring fee per object                 |
| Standard-IA                | Read less than once a month           | 30 days          | Retrieval fee, objects billed as 128 KB minimum |
| One Zone-IA                | Same, reproducible data               | 30 days          | Retrieval fee, one availability zone            |
| Glacier Instant Retrieval  | Archives read a few times a year      | 90 days          | Higher retrieval fee, 128 KB minimum            |
| Glacier Flexible Retrieval | Archives, restore in minutes to hours | 90 days          | Restore before reading                          |
| Glacier Deep Archive       | Long-term retention                   | 180 days         | Restore takes hours                             |

Three habits follow from that table. Don't move small objects to an infrequent-access class: the 128 KB minimum can make them more expensive than in Standard. Don't move data you might delete soon: the minimum duration is billed anyway. And when you can't predict access, use Intelligent-Tiering instead of guessing.

For egress, put a CDN in front of anything public, or choose a provider whose pricing fits the workload. Cloudflare R2 charges nothing for data transfer out; Backblaze B2 and IDrive e2 include egress up to three times the stored volume. The [provider comparison](/gui#prices) has the current figures.

## 6. Names and structure

- **Bucket names** are global on AWS: 3 to 63 characters, lowercase letters, digits and hyphens. Avoid dots: they break the TLS certificate of virtual-hosted URLs.
- **One bucket per purpose and per environment**: `acme-prod-uploads`, `acme-staging-uploads`, `acme-prod-logs`. Policies, lifecycle rules and cost reports all work at bucket level, so a bucket that mixes purposes can't be managed cleanly.
- **Prefixes are your folders.** S3 has no directories, only keys that contain slashes. Choose a prefix scheme you can write lifecycle rules and policies against: `exports/2026/12/`, `tenants/<id>/`.
- **Keys should survive a URL.** Stick to letters, digits, `-`, `_`, `.` and `/`. Spaces, accents and `+` are legal and cause years of small bugs in tools that encode them differently.
- **Randomised prefixes are obsolete advice.** Since 2018, S3 scales request rates per prefix automatically. Date-based keys are fine.

## 7. Uploads

Anything above roughly 100 MB should go up as a **multipart upload**: parts of 5 MiB to 5 GiB, up to 10,000 of them, sent in parallel and retried individually. The AWS CLI and the SDKs do it for you above a threshold.

One change is worth knowing about. Since January 2025, the AWS SDKs and CLI add a CRC checksum to every upload by default. Amazon S3 verifies it, which is good. Several S3-compatible services reject it, which shows up as failed uploads after a tool update. The cure is one setting, `request_checksum_calculation = when_required`, explained in [S3 connection errors](/blog/s3-connection-errors).

## 8. Watch the bucket

- **S3 Storage Lens** gives, for free, the size and object count of every bucket, and shows how much of it is noncurrent versions and incomplete multipart uploads: the two silent costs of section 4.
- **AWS Budgets** sends an alert when the S3 line passes a threshold. Set one, even a generous one.
- **Server access logs** or **CloudTrail data events** record who read what. Write them to a separate bucket, with their own expiry rule, or they become a cost of their own.

## The checklist

1. Block Public Access is on, ACLs are disabled.
2. Sharing goes through presigned URLs or a CDN, never a public bucket.
3. Each tool has its own key, limited to one bucket. No root keys.
4. The bucket policy denies requests without TLS.
5. Versioning is on for anything you can't regenerate.
6. A lifecycle rule expires noncurrent versions and aborts incomplete multipart uploads.
7. The storage class matches how the data is read, minimum durations included.
8. Public content is served through a CDN, not from the bucket.
9. A budget alert exists.
10. There is a copy of the important data outside the bucket.

## Where a bucket browser fits

Most of the list above is set once, in the console or in Terraform. The daily part is different: checking what a job actually wrote, fixing a config file, sending a file to someone. That is what [Universal S3 Client](/) is for, on iPhone, iPad and Mac. It opens one bucket per connection with exactly the scoped key described in section 2, so it never needs more permissions than it should have. It doesn't edit policies, lifecycle rules or versioning: those stay where they belong, in your provider's console.
