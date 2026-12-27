# LASERCUTSVG V2: release and publishing

This is a **separate website** for the new repository. The existing site and its Cloudflare resources are not touched.

Production: [LASERCUTSVG at Saleem Studio](https://lasercutsvg.saleemstudio.workers.dev/). Cloudflare Workers Builds is connected directly to the GitHub repository, using production branch main, root directory /, and deploy command npx wrangler deploy. No second deployment workflow needs to be configured.

## Included improvements

- 1,042 ready-design presets (147 new in Studio 2.1/2.2, plus 50 from V2), editable with the original vector generators; all new designs have a preview thumbnail, dimensions and production metadata.
- A dedicated dashboard with Create, Designs, Editor and Preview navigation; improved desktop/tablet/mobile layouts. Switch between Gallery mode (default) and Workshop mode without losing edits. The layout preference is remembered in your browser.
- A diverse Featured category, a New category prioritizing recent designs, and all matches paginated for home search.
- Cached category and multilingual search indexes; the 1.2 MB free shape pack loads only when a visitor actually selects a category or search that needs it.
- On design changes, stale results are not displayed as current and downloads wait for the correct design. Existing full-quality rendering and file formats are kept.
- Clearer artwork size versus the SVG bed-sized viewport, accurate decimal measurements and project-specific file names.
- The 197 new design names and new interface labels are translated for Arabic, Kurdish (Badini), French and Turkish.

- One-click ZIP bundles collect all SVG sheets, assembly/cut instructions and a manifest. Machine-control G-code is never included.

## Run locally

1. Use Node.js 22.12 or later (Node.js 24 was used for the tests).
2. Run `node serve.mjs`.
3. Open http://localhost:8787. The editor, design library and local exports work without Cloudflare. AI and optional account integrations need the Worker deployment.

## Verify before deploying

- `npm test` — original geometry tests (Python 3 and Pillow are required for sample images).
- `node test/studio-gallery.mjs` — 50 new presets, metadata and preview thumbnails.
- `npm install` then `npm run test:preview` — exercises the real editor and a delayed worker, makes sure stale export is blocked, verifies SVG download and lazy free shapes.
- `npm run test:dashboard` — checks both dashboard arrangements, persistence, live editor state, accessible navigation and unavailable browser storage.
- `node test/standalone-deploy.mjs` — verifies the new Cloudflare origin is served rather than redirected to the old domain.
- `sh build.sh` — production build, no deployment or credentials necessary.

## Publish from GitHub on Cloudflare

The live site already uses Cloudflare Workers Builds directly. The GitHub Actions workflow below is an alternative for a separately configured account, not a second deployment path:

1. In the new repository, open **Settings → Secrets and variables → Actions**.
2. Add a Cloudflare API token scoped to the new Worker, and your Cloudflare Account ID, as **repository secrets**:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
3. On GitHub, open **Actions → Deploy LASERCUTSVG to Cloudflare → Run workflow**. The workflow then runs the same deployment whenever `main` changes.
4. In the Cloudflare dashboard, enable the account's workers.dev subdomain if needed. The new website uses `https://lasercutsvg.<your-subdomain>.workers.dev`. The exact address appears in the deployment log.

Alternatively, connect the new GitHub repository from Cloudflare Workers & Pages and select `main` with deploy command `npx wrangler deploy`. Use only one automatic deployment path. Set up on Cloudflare's free plan and stay within free quotas; AI processing has a separate usage allowance. Do not enable paid services without reviewing them first.

Deployment is skipped until both Actions secrets are configured. Never share or commit credentials, existing account identifiers or the original site's private configuration. The original site is not a custom route or target in this repository. The Worker sets site metadata from the new request origin.

Optional original capabilities remain in the code but need separate authorization and configuration:
- Custom orders: set `PUBLIC_ORDER_WHATSAPP` to your authorized public contact number (country code and digits only); order links remain hidden until then.
- Google Drive: new OAuth client / allowed origin for the V2 address.
- Telegram: a separate bot token; configure `SITE_ORIGIN`, dedicated storage and cron only if wanted.
- Android: the legacy APK and app source target the original domain. They are not published in the V2 web build; rebuild for the new URL only after it is selected.
