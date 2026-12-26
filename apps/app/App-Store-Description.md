# App Store listing — Universal S3 Client

The text of the App Store listing. All of it was entered in App Store Connect on 2026-12-26, in the draft of version
26.12.1; it reaches the store when that version is approved. The listing live until then still describes an older app
(master password, camera upload, "works offline", Material Design, iOS 13, Azure). Every sentence below is something
the app does; check `src/` before adding one.

The name, the subtitle, the description, the keywords, "What's New" and the privacy policy URL are published with a
new version. The promotional text can change at any time. The listing has one language, English (U.S.).

## Privacy policy URL (App Information)

```
https://universals3client.com/privacy
```

The listing pointed to `github.com/vincentventalon/UniversalS3Client/blob/master/PrivacyPolicy.md`, which returned 404
from the move to `apps/app/` in July 2026 until a file was put back at the root on 2026-12-26.

## Screenshots

Six for iPhone and six for iPad, in `store/screenshots/` (sizes, App Store Connect slots, what they show and how to
regenerate them: `store/README.md`). They replace the ones dated August 2025, which show the interface from before
26.12.0.

## Marketing URL, support URL, copyright

```
https://universals3client.com
https://github.com/vincentventalon/UniversalS3Client
2026 Consulting WEB3 & Data VV LIMITED
```

The marketing URL was the GitHub repository and the copyright read "DATA CONSULTING VV 2025" until 26.12.1.

## What's New in 26.12.1 (4,000 characters max)

```
• Vultr Object Storage connects again: the region list now uses Vultr's real cluster names.
• More regions for AWS, Backblaze B2, Wasabi, DigitalOcean Spaces, Scaleway, IBM Cloud and Oracle Cloud.
• The app no longer contacts a Google address to check whether the device is online. It now talks only to your storage provider.
• Azure is no longer offered: Azure Blob Storage has no S3 API, so that entry could never connect.
```

## Name (30 characters max)

```
Universal S3 Client
```

"Universal S3 client" until 26.12.1.

## Subtitle (30 characters max)

```
S3 browser for R2, B2, MinIO
```

"Free multi S3 storage client" until 26.12.1. The keywords below are chosen for this subtitle: change them together.

## Promotional text (170 characters max)

```
Open an S3 bucket from your iPhone, iPad or Mac: browse, upload, preview and edit files, share presigned links. Free, open source, no account.
```

## Keywords (100 characters max, comma-separated, no word already in the name or subtitle)

```
aws,bucket,cloudflare,backblaze,wasabi,hetzner,object,storage,presigned,upload,files,spaces,gcs,oci
```

## Description

```
Universal S3 Client opens your S3 buckets on iPhone, iPad and Mac. Pick your provider, type the bucket name, paste an access key, and browse your files. It is free and open source, with no account, no ads and no tracking.

WORKS WITH S3 AND S3-COMPATIBLE STORAGE
• AWS S3, Cloudflare R2, Backblaze B2, Wasabi
• Hetzner, Scaleway, DigitalOcean Spaces, Vultr, Linode
• Google Cloud Storage (HMAC keys), Oracle Cloud, IBM Cloud
• iDrive e2, MinIO and any other S3-compatible server, by its address
The app builds the right endpoint for each provider and tests the connection before saving it. If something is wrong, it tells you which field: the access key, the secret key, the bucket or the region.

BROWSE
• Folders with breadcrumbs, list or grid view, image thumbnails
• Search by name, sort by name, date, size or kind
• Size, type, date and path of any object

UPLOAD AND ORGANISE
• Upload several files from Files or photos from your library
• Multipart uploads with a real progress bar
• Create folders, rename, copy and delete files and whole folders
• Select several items to copy or delete them together

PREVIEW AND EDIT
• Images, full screen with zoom
• JSON and YAML as a tree, CSV as a table, text and code with line numbers and search
• Edit files up to 1 MB and save them back to the bucket

SHARE
• Create a presigned link to a private file, valid for 1 hour, 1 day or 7 days
• Copy it or send it from the share sheet

PRIVATE BY DESIGN
• Your keys are stored in the device Keychain
• No account and no server of ours: the app talks to your storage provider directly
• No ads, no in-app purchases
• A key limited to a single bucket is enough: the app opens one bucket per connection and never asks for the list of all your buckets

GOOD TO KNOW
• A folder shows its first 1,000 entries
• Files are opened or shared through links; there is no "Save to Files"
• Bucket settings (versioning, lifecycle, policies) stay in your provider's console
• An internet connection is required

Requires iOS 15.1 or later. Also runs on Apple Silicon Macs and Apple Vision Pro.

Source code: github.com/vincentventalon/UniversalS3Client
Setup guides for each provider: universals3client.com/gui
```

## Not to claim

Checked against the code on 2026-12-26. None of these exists in the app:

- a master password, Face ID lock or app-level encryption (keys are in the Keychain, nothing more)
- upload from the camera, or of videos from the photo library
- file download or "Save to Files"
- offline use
- sync, backup, bucket creation or deletion, a list of the account's buckets
- Azure Blob Storage (it has no S3 API)
