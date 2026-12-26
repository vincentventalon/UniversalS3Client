# 2026-12-25 — Marketing site: content rewritten from verified facts

## What changed

- **Provider pages** (`/gui/<provider>`, 14 pages): from about 550 to about 1,500 words each. New sections: what the
  provider's S3 API is, a facts table with prices, how to create and scope a key, the connection form of the app field by
  field, the same connection from the AWS CLI, an S3 compatibility table, provider-specific troubleshooting, links to
  guides and to the provider's documentation. Every provider fact was re-checked on the provider's own pages on
  2026-12-25 (`PROVIDERS_REVIEWED`).
- **Claims about the app** corrected against the code of 26.12.0: a connection opens one bucket (the app does not list
  buckets, so `ListAllMyBuckets` is not needed), there is no in-app download (files open or are shared through presigned
  links), multi-select does copy and delete.
- **Azure Blob Storage**: it has no S3 API, so the page no longer presents the app as a client for it. It explains why,
  maps S3 terms to Azure ones and lists the tools that work. The site now counts 14 providers.
- **Vultr**: the page tells readers to connect with the generic entry and the full hostname (`ewr1.vultrobjects.com`):
  the app's Vultr entry builds hostnames without the cluster number, which do not resolve.
- **Guides**: `s3-best-practices` rewritten (it claimed features the app does not have); two new guides,
  `s3-presigned-urls` and `s3-connection-errors`; the CloudFront guide gained a troubleshooting section.
- **Internal linking**: every provider page links to guides, to three related providers and to the comparison on `/gui`;
  every guide links to provider pages; the footer links all of them from every page; `/gui` has endpoint and price tables.
- **New page** `/about` (who makes the app, key facts table).
- **Technical**: tag archives out of the sitemap, `lastmod` on dated pages, `BlogPosting` JSON-LD, meta descriptions on
  `/blog`, `/privacy`, `/terms`, shorter provider meta descriptions, HSTS header, homepage title led by "Free S3 Client
  for Mac, iPhone & iPad".

## How to judge it

Read Search Console no earlier than 28 days after the deploy (2027-01-22), with the `gsc-review` skill: volumes are low,
so anything read sooner is noise.

## To keep in sync

`appName`, `appRegions` and `connect` in each provider file describe the app's presets. When
`apps/app/src/config/providers.ts` changes (regions added, the Vultr hostnames fixed, the Azure entry removed), update
the matching provider file in the same change.

## After the next app release

The same day, three defects found while checking the pages against the app were fixed in `apps/app` (see the
"Unreleased" section of `apps/app/CHANGELOG.md`): the Vultr region list (real cluster names), the missing regions of
AWS, Backblaze B2, Wasabi, DigitalOcean Spaces, Scaleway, IBM Cloud and Oracle Cloud, and the connectivity check that
called a Google address. They reach users with the next App Store release, not before.

The site describes the app people can install. So on the day that release is live, and not earlier, update
`appRegions` and `connect` (and for Vultr `appName`, the quirk and the fix that mention the Vultr entry) in
`vultr.ts`, `aws-s3.ts`, `backblaze-b2.ts`, `wasabi.ts`, `digitalocean-spaces.ts`, `scaleway.ts`, `ibm-cloud.ts` and
`oracle-cloud.ts`.

On 2026-12-26 the version was set to 26.12.1, which also stops offering Azure when adding a bucket. Two more things
to change on the day 26.12.1 is live, and not earlier:

- `src/pages/gui/azure-blob.astro` says "The app's provider list still shows an Azure entry; it cannot connect".
  Replace it with what 26.12.1 does: Azure is not in the list.
- `src/pages/privacy.md` says the connectivity check to a Google address exists "up to and including version
  26.12.0". Nothing to change there; check that the sentence is still true of the version on the store.

- The hero image of the Vultr page (`src/assets/images/app/form-vultr.webp`) shows the generic MinIO entry with a
  Vultr host name, as the page tells people to do with 26.12.0. Change `FORMS["vultr"]` in `apps/app/store/site.py`
  to the Vultr entry and regenerate the image. Regenerate the others too if their region list is shown.

To know whether 26.12.1 is live: `curl -s "https://itunes.apple.com/lookup?id=6747045182" | grep -o '"version":"[^"]*"'`.
