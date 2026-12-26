# Universal S3 Client: the app

An S3 client for iPhone, iPad and Mac, built with Expo and React Native. It is
[on the App Store](https://apps.apple.com/app/id6747045182), free, with no account.

## What it does

- **Connections.** One connection opens one bucket: you choose a provider, type the bucket name and paste an access
  key. The app builds the endpoint, tests the connection (it lists the bucket root) before saving, and says which
  field is wrong when the test fails. It never asks for the list of an account's buckets, so a key limited to one
  bucket is enough.
- **Browsing.** Folders with breadcrumbs, list or grid view, image thumbnails, search by name, sort by name, date,
  size or kind. A folder shows its first 1,000 entries.
- **Uploads.** Any file from Files, images from the photo library. Multipart uploads (5 MB parts, 4 at a time) with a
  progress bar. A file is read into memory before it is sent.
- **Organising.** Create folders, rename, copy and delete files and whole folders, one item or a selection. Pasting
  into another connection downloads each object and uploads it again (`copyFileCrossBucket` in `s3Service.ts`).
- **Viewers.** Images with zoom, JSON and YAML as a tree, CSV as a table, text and code with line numbers and search.
  Files up to 1 MB can be edited and saved back.
- **Sharing.** Presigned links valid for 1 hour, 1 day or 7 days, copied or sent through the share sheet.

What it does not do: download files to the device, create or delete buckets, change bucket settings, sync, back up, or
work offline.

## Providers

AWS S3, Backblaze B2, Cloudflare R2, DigitalOcean Spaces, Google Cloud Storage (HMAC keys), Hetzner, IBM Cloud Object
Storage, iDrive e2, Linode (Akamai), MinIO, Oracle Cloud, Scaleway, Vultr and Wasabi. The MinIO entry takes any server
address, so it also opens any other S3-compatible storage.

The presets (endpoint pattern and regions) are in `src/config/providers.ts`. What each provider's form asks for is
derived from them in `src/components/connectionModel.ts`.

Azure Blob Storage has no S3 API. It is no longer offered for new connections; one saved by an older version still
shows in the list and can be removed.

## Privacy and security

- Connections, keys included, are stored in the Keychain through `expo-secure-store`, one entry per connection
  (`src/services/secureStorage.ts`). A single-entry format used by old versions is migrated at launch.
- The app has no backend, no analytics and no crash reporting. It talks only to the storage provider of each
  connection, over HTTPS.
- There is no app lock or master password: protection is the one the device gives the Keychain.

The privacy policy is at <https://universals3client.com/privacy>.

## Run it

```bash
npm install --legacy-peer-deps   # plain `npm install` fails on peer conflicts
npm start                        # Expo dev server
npm test                         # jest-expo, tests in src/**/__tests__
npm run lint
npm run format:check
```

## Code

```
App.tsx              screens and navigation state
src/config/          provider presets
src/services/        S3 calls (s3Service.ts), Keychain storage, reset
src/components/      screens: home list, connection form, file browser, object details, viewers
src/ui/              design system primitives (rules in src/ui/README.md)
src/theme/           colours, spacing, typography
```

- Expo SDK 54, React Native 0.81, React 19, TypeScript in strict mode. iOS 15.1 or later.
- `@aws-sdk/*` is pinned to 3.188.0: later versions add checksums by default, which breaks uploads to Hetzner. Do not
  upgrade without testing against a Hetzner bucket.

## Release

Versions follow CalVer `YY.M.MICRO`, in `expo.version` of `app.json`. Add the entry to `CHANGELOG.md` in the same
commit as the version.

1. Push the tag `vYY.M.MICRO` on `master`. `.github/workflows/release-ios.yml` checks that the tag equals
   `expo.version`, then queues an EAS `production` build. The build number is incremented by EAS.
2. When the build is finished on [expo.dev](https://expo.dev), send it to App Store Connect:
   `npx eas submit -p ios --latest`.
3. In App Store Connect, attach the build to the new version and submit it for review. The listing text is in
   `App-Store-Description.md`.

The CI build needs the repository secret `EXPO_TOKEN`.

## Licence

MIT, see [`LICENSE`](../../LICENSE) at the root of the repository.
