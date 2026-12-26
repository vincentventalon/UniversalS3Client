# Universal S3 Client — development guide

The detail behind `CLAUDE.md`.

## Layout

Moved from CLAUDE.md on 2026-12-10.

Universal S3 Client — a loose monorepo (no workspaces). Each app is self-contained: `cd` into it and run its own `npm install`.

- `apps/app/` — Expo / React Native iOS client shipped on the App Store (**real users — don't break it**). Bundle ID `com.vincentventalon.universals3client`.
- `apps/marketing/` — Astro static marketing site at universals3client.com (ex-`us3static`).
- `packages/`, `macos/` — empty placeholders, not populated.

## apps/app (Expo)

Moved from CLAUDE.md on 2026-12-10.

- Install with `npm install --legacy-peer-deps` — plain `npm install` fails on peer conflicts.
- Dev: `npm start` / `npm run ios`. For anything not covered by tests, verify by booting `npm start` as a smoke test.
- Test: `npm test` (jest-expo). Tests live in `src/**/__tests__`; unit-test pure logic (e.g. `utils/`) — component tests need native-module mocks.
- Lint/format: `npm run lint` (`expo lint`, flat config), `npm run format` (Prettier). The shipped source has pre-existing lint warnings — don't mass-fix them in unrelated changes.
- CI (`.github/workflows/lint.yml`) runs lint + tests for the app and `npm run check` for marketing on every push/PR.
- **AWS SDK v3 is pinned to 3.188.0 for Hetzner compatibility** (newer versions enforce payload checksums that break Hetzner uploads). Do not upgrade `@aws-sdk/*` without testing against Hetzner.
- Versioning is CalVer `YY.M.MICRO` in `app.json` (`expo.version`). A release tag `vX.Y.Z` **must** match `expo.version` or CI fails — use `/release-ios`.
- Azure is a retired preset (`RETIRED_PROVIDERS` in `src/components/connectionModel.ts`): Azure Blob Storage has no S3 API. Its config stays in `src/config/providers.ts` so that a connection saved by an older version still loads and can be removed; the picker no longer offers it. Retire a provider the same way, never by deleting its type.
- Docs that describe the app: `apps/app/README.md` (what it does), `CHANGELOG.md` (one entry per version, added with the version bump) and `App-Store-Description.md` (listing text) and `store/` (the App Store screenshots and the script that renders them from the web build; regenerate them when a screen they show changes). The privacy policy lives on the site (`apps/marketing/src/pages/privacy.md`); `PrivacyPolicy.md` at the repo root only points to it, and stays there because the App Store listing links to that path.
- TypeScript is `strict`. UI is built on the in-house design system: tokens in `src/theme/`, primitives in `src/ui/` (rules and snippets in `src/ui/README.md` — never hardcode a colour; toasts and in-app dialogs instead of `Alert.alert`). Light and dark follow the system. No iOS simulator on the Mac: screens are checked as the react-native-web render at phone size. Secrets go through `expo-secure-store` (Keychain).

## apps/marketing (Astro)

Moved from CLAUDE.md on 2026-12-10.

- Dev: `npm run dev` (port 3000). Build: `npm run build` → `dist/`.
- Lint/format before committing: `npm run check` (astro + eslint + prettier); `npm run fix` auto-fixes. Prettier: single quotes, semicolons, 2-space, 120-col.
- **Programmatic SEO**: each provider in `src/data/providers/<slug>.ts` generates one `/gui/<provider>` landing page (template `src/pages/gui/[slug].astro`). Add a provider = add its file, then list it in `src/data/providers.ts`, which holds the types.
  - Two sources, never mixed up: what the **provider** does (endpoint, regions, prices, S3 features) comes from its own documentation, linked in `docs` and `pricingUrl`; what the **app** does (`appName`, `appRegions`, `connect`) mirrors `apps/app/src/config/providers.ts` and `connectionModel.ts`. When the app's presets change, these fields change with them.
  - `PROVIDERS_REVIEWED` is the day the facts and prices were last checked. It is shown on the pages ("checked in December 2026") and is the sitemap `lastmod` of `/`, `/gui` and `/gui/*`: bump it only after re-checking the figures.
  - Azure Blob Storage has no S3 API: it has its own page (`src/pages/gui/azure-blob.astro`) that says so, outside the template.
- **App screens** on the home page and in the hero of each provider page are real renders of the app, not mock-ups: `src/components/usc/AppShot.astro` shows `src/assets/images/app/<name>.webp`, and `apps/app/store/site.py` produces those files from the app's code (`apps/app/store/README.md`). A provider page shows the "Add Bucket" form as the app fills it for that provider, so the image follows the same rule as `connect`: it changes when the preset changes, on the day the release is live.
- **Guides** (`src/data/post/*.md`): the provider pages link to them by slug (`guides` in each provider file), and each post links back to provider pages through `src/data/guides.ts`. The footer (`src/navigation.ts`) links every provider page and every guide from every page.
- **Claims about the app** must match the code in `apps/app` (one bucket per connection, no bucket listing, no in-app download, presigned links of 1 hour / 1 day / 7 days, editing up to 1 MB). Check there before writing a feature sentence.
- Deploy is to Cloudflare Workers static assets (`wrangler-static.toml`, served from `dist/`): manual via `./deploy.sh` (or `npm run deploy`), or auto on push to master touching `apps/marketing/**` (`.github/workflows/deploy-marketing.yml`, needs the `CLOUDFLARE_API_TOKEN` repo secret). The zone `universals3client.com` must live on Cloudflare for the routes to bind.
- **Sitemap / Google Search Console**: `@astrojs/sitemap` builds `dist/sitemap-index.xml` + `dist/sitemap-0.xml` at build; the AstroWind vendor integration auto-appends the `Sitemap:` line to `dist/robots.txt` (so `public/robots.txt` intentionally omits it — don't add it there). Live at `https://universals3client.com/sitemap-index.xml`. GSC property is `sc-domain:universals3client.com`. The sitemap was submitted to GSC via the Search Console API on 2026-07-19 — re-submit is idempotent and rarely needed (Google re-fetches from robots.txt), but to do it programmatically:
  ```sh
  TOKEN=$(gcloud auth application-default print-access-token)
  curl -X PUT -H "Authorization: Bearer $TOKEN" -H "X-Goog-User-Project: siteos-saas" \
    "https://searchconsole.googleapis.com/webmasters/v3/sites/sc-domain%3Auniversals3client.com/sitemaps/https%3A%2F%2Funiversals3client.com%2Fsitemap-index.xml"
  ```
  gcloud ADC on this machine is authorized for the Search Console API across all the portfolio's `sc-domain:` properties (`GET .../v3/sites` to list; without the `X-Goog-User-Project: siteos-saas` header the API answers 403) — same token works for `templatefox.com`, `photocv.fr`, etc.

## Conventions

Moved from CLAUDE.md on 2026-12-10.

- Commit messages use conventional prefixes seen in the log: `feat:` `fix:` `ci:` `refactor:`.
- The parent portfolio CLAUDE.md (`~/Code/cockpit/CLAUDE.md`) holds cross-project context only; product-specific detail lives here.
