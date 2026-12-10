# Universal S3 Client

Loose monorepo, no workspaces: `cd` into an app and run its own install.
`apps/app/` — Expo / React Native iOS client on the App Store (**real users — don't break it**). `apps/marketing/` — Astro site, universals3client.com.

## Commands
- App: `npm install --legacy-peer-deps` · `npm test` · `npm run lint` · smoke test with `npm start`.
- Marketing: `npm run dev` · `npm run build` · `npm run check` before committing.
- Marketing deploys on push to `master` touching `apps/marketing/**` (CI). iOS release: `/release-ios`.

## Guardrails
- Do not upgrade `@aws-sdk/*` (pinned 3.188.0) without testing against Hetzner: newer versions break Hetzner uploads.
- A release tag `vX.Y.Z` must equal `expo.version` in `app.json` (CalVer `YY.M.MICRO`).
- Secrets go through `expo-secure-store` (Keychain).
- Don't mass-fix pre-existing lint warnings in unrelated changes.
- Don't add a `Sitemap:` line to `public/robots.txt` (the build appends it).

## Where to read
- `docs/DEV.md` — app and marketing detail, programmatic SEO (`src/data/providers.ts`), Cloudflare deploy, GSC recipe, conventions
