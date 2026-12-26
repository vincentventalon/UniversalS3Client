# Universal S3 Client

A free S3 client for iPhone, iPad and Mac, and its website. It opens buckets on AWS S3 and on S3-compatible storage
(Cloudflare R2, Backblaze B2, Wasabi, Hetzner, MinIO and others) with keys that stay in the Keychain of the device.

- App Store: <https://apps.apple.com/app/id6747045182>
- Website and setup guides per provider: <https://universals3client.com>
- Privacy policy: <https://universals3client.com/privacy>

## Layout

One repository, two self-contained apps. There is no root package manager: `cd` into the app you want.

```
apps/
  app/        the client, Expo / React Native (the product on the App Store)
  marketing/  universals3client.com, a static Astro site
docs/         development guide (DEV.md) and decisions
```

## apps/app: the client

What it does, how to run it and how a release is cut: [`apps/app/README.md`](apps/app/README.md).

```bash
cd apps/app
npm install --legacy-peer-deps
npm start
```

## apps/marketing: the website

A static site built with Astro and served by Cloudflare. A push to `master` that touches `apps/marketing/**` builds
and deploys it (`.github/workflows/deploy-marketing.yml`).

```bash
cd apps/marketing
npm install
npm run dev      # local server
npm run check    # astro + eslint + prettier, before committing
npm run build    # -> dist/
```

Each provider page under `/gui/<provider>` comes from one file in `apps/marketing/src/data/providers/`. The rules for
editing them are in [`docs/DEV.md`](docs/DEV.md).

## Tests

Branches named `feature/**` are linted, tested and built by `.github/workflows/branche.yml`. `master` runs the same
checks on every push.

## Licence

MIT, see [`LICENSE`](LICENSE).
