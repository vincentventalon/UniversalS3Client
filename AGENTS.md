# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

Universal S3 Client — a loose monorepo (no workspaces). Each app is self-contained: `cd` into it and run its own `npm install`.

- `apps/app/` — Expo / React Native iOS client shipped on the App Store (**real users — don't break it**). Bundle ID `com.vincentventalon.universals3client`.
- `apps/marketing/` — Astro static marketing site at universals3client.com (ex-`us3static`).
- `packages/`, `macos/` — empty placeholders, not populated.

## apps/app (Expo)

- Install with `npm install --legacy-peer-deps` — plain `npm install` fails on peer conflicts.
- Dev: `npm start` / `npm run ios`. For anything not covered by tests, verify by booting `npm start` as a smoke test.
- Test: `npm test` (jest-expo). Tests live in `src/**/__tests__`; unit-test pure logic (e.g. `utils/`) — component tests need native-module mocks.
- Lint/format: `npm run lint` (`expo lint`, flat config), `npm run format` (Prettier). The shipped source has pre-existing lint warnings — don't mass-fix them in unrelated changes.
- CI (`.github/workflows/lint.yml`) runs lint + tests for the app and `npm run check` for marketing on every push/PR.
- **AWS SDK v3 is pinned to 3.188.0 for Hetzner compatibility** (newer versions enforce payload checksums that break Hetzner uploads). Do not upgrade `@aws-sdk/*` without testing against Hetzner.
- Versioning is CalVer `YY.M.MICRO` in `app.json` (`expo.version`). A release tag `vX.Y.Z` **must** match `expo.version` or CI fails — use `/release-ios`.
- TypeScript is `strict`. UI is built on the in-house design system (`src/theme/`, `src/ui/`, rules in `src/ui/README.md`). Secrets go through `expo-secure-store` (Keychain).
- Azure is a retired preset: it stays in `src/config/providers.ts` so that old saved connections still load, but `sortedProviderTypes()` no longer offers it.

## apps/marketing (Astro)

- Dev: `npm run dev` (port 3000). Build: `npm run build` → `dist/`.
- Lint/format before committing: `npm run check` (astro + eslint + prettier); `npm run fix` auto-fixes. Prettier: single quotes, semicolons, 2-space, 120-col.
- **Programmatic SEO**: each provider in `src/data/providers/<slug>.ts` generates one `/gui/<provider>` landing page; `src/data/providers.ts` holds the types and the list. Provider facts come from the provider's documentation, app facts from the code in `apps/app`: read `docs/DEV.md` before editing a page. Azure Blob Storage has no S3 API and has its own page (`src/pages/gui/azure-blob.astro`).
- Deploy is to Cloudflare Workers static assets (`wrangler-static.toml`, served from `dist/`): manual via `./deploy.sh` (or `npm run deploy`), or auto on push to master touching `apps/marketing/**` (`.github/workflows/deploy-marketing.yml`, needs the `CLOUDFLARE_API_TOKEN` repo secret). The zone `universals3client.com` must live on Cloudflare for the routes to bind.
- **Sitemap / Google Search Console**: `@astrojs/sitemap` builds `dist/sitemap-index.xml` + `dist/sitemap-0.xml` at build; the AstroWind vendor integration auto-appends the `Sitemap:` line to `dist/robots.txt` (so `public/robots.txt` intentionally omits it — don't add it there). Live at `https://universals3client.com/sitemap-index.xml`. GSC property is `sc-domain:universals3client.com`. The sitemap was submitted to GSC via the Search Console API on 2026-07-19 — re-submit is idempotent and rarely needed (Google re-fetches from robots.txt), but to do it programmatically:
  ```sh
  TOKEN=$(gcloud auth application-default print-access-token)
  curl -X PUT -H "Authorization: Bearer $TOKEN" -H "X-Goog-User-Project: siteos-saas" \
    "https://searchconsole.googleapis.com/webmasters/v3/sites/sc-domain%3Auniversals3client.com/sitemaps/https%3A%2F%2Funiversals3client.com%2Fsitemap-index.xml"
  ```
  gcloud ADC on this machine is authorized for the Search Console API across all the portfolio's `sc-domain:` properties (`GET .../v3/sites` to list) — same token works for `templatefox.com`, `photocv.fr`, etc.

## Conventions

- Commit messages use conventional prefixes seen in the log: `feat:` `fix:` `ci:` `refactor:`.
- The parent portfolio AGENTS.md (`~/Code/cockpit/AGENTS.md`) holds cross-project context only; product-specific detail lives here.
