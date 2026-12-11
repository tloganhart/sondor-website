# sondor-web

Two static Astro sites and one shared design system.

| Path | What | Deploys to |
| --- | --- | --- |
| `sites/sondor-ai` | Marketing and sales front door. Home, Pricing (with trial terms), About, Questions, Download, Privacy, Terms, 404. How it works is hidden: its source is `src/pages/_how-it-works.astro`, which Astro does not build, and nothing links to it. | `sondor.ai` (custom domain bound; until launch, `sites/sondor-ai/functions/_middleware.js` sends its marketing pages on `sondor.ai` and `www.sondor.ai` only to `beta.sondor.ai` with a 302, and is deleted at launch; every other host, such as `sondor-website.pages.dev`, serves the site normally; `/verify/<id>` and `/download/windows` are never redirected; `public/_redirects` is gone) |
| `sites/beta` | Single-page closed beta landing page with the application form built in. | `beta.sondor.ai` (replaces the live page after review) |
| `packages/design` | Tokens, fonts, brand assets, shared Astro components, and `config.ts` (prices, tier names, trial facts, cap). | consumed by both |

Static output only. No SSR, no adapter, no React. The main site ships zero JavaScript. The beta site ships one small script for the form.

One exception, server side and invisible to every page: `sites/sondor-ai/functions/verify/[id].js` is a Cloudflare Pages Function on the Workers runtime that passes `/verify/<id>` through to the sondor-app backend, which renders provenance verification pages live. It adds nothing to any page's payload and the pages themselves stay static.

A second function, `sites/sondor-ai/functions/download/windows.js`, answers `https://sondor.ai/download/windows` with a 302 to `releases/latest/download/Sondor-Setup.exe` in the public `tloganhart/sondor-releases` repository. It makes no outside request and caches nothing, so every release there must carry the installer under that fixed name (sondor-app's `npm run release:win` attaches it). The address is not redirected to beta either. It needs no environment variable.

## Run it

```
npm install
npm run dev:main      # sondor.ai on http://localhost:4321
npm run dev:beta      # beta.sondor.ai on http://localhost:4321
npm run build         # builds both into sites/*/dist
npm run check         # https link check, then Humanizer copy lint + SEO length lint against the built HTML
npm run lint:https    # fails on any plain-http link to a Sondor address in a tracked file (no build needed)
node scripts/lighthouse.mjs   # Lighthouse (PageSpeed engine) on the built output
node scripts/test-form.mjs    # exercises the beta form end to end against a mock endpoint
```

Node 22 (`.nvmrc`).

## Cloudflare Pages settings

Two Pages projects, both connected to this repo. Same build for each, different root directory.

| Setting | sondor.ai project | beta.sondor.ai project |
| --- | --- | --- |
| Framework preset | Astro | Astro |
| Root directory | `sites/sondor-ai` | `sites/beta` |
| Build command | `cd ../.. && npm ci && npm run build:main` | `cd ../.. && npm ci && npm run build:beta` |
| Build output directory | `dist` | `dist` |
| Node version | `NODE_VERSION=22` (environment variable) | same |
| Custom domain | sondor.ai (bound; marketing pages on `sondor.ai` and `www.sondor.ai` redirect to beta until launch via `functions/_middleware.js`, deleted at launch) | none until review is done |

The `cd ../..` is needed because the workspace root holds the lockfile. Binding a custom domain is a dashboard step, not a repo change.

Pages looks for a `functions` directory beside the configured root directory, which is why the verification proxy lives at `sites/sondor-ai/functions/` and not at the workspace root. It needs no `wrangler.toml` and no compatibility flag: it uses only standard Web APIs.

## Environment variables

Every one is optional. Unset means the feature renders nothing or degrades on purpose. Copy `sites/*/.env.example` to `.env` for local use, or set them on the Pages project.

| Variable | Site | Effect when set | State |
| --- | --- | --- | --- |
| `PUBLIC_BETA_APPLY_ENDPOINT` | beta | The URL the application form POSTs to. While unset, submitting shows a "not open yet" message and sends nothing. | **Set** in the sondor-beta Cloudflare Pages project's variables; the value is not stored in this repository |
| `PUBLIC_CF_ANALYTICS_TOKEN` | both (one token per Pages project) | Renders the Cloudflare Web Analytics beacon. | **unset** |
| `PUBLIC_NOINDEX` | both | `1` adds `<meta name="robots" content="noindex">` to every page. Set it on the sondor.ai Pages project until launch so the production pages.dev URL stays out of search. | unset |
| `PUBLIC_SITE_URL` | both | Overrides the canonical origin used in `<link rel="canonical">`, Open Graph URLs and the sitemap. Defaults to `https://sondor.ai` / `https://beta.sondor.ai`. | unset, correct for production |
| `SONDOR_VERIFY_ORIGIN` | sondor.ai | The sondor-app backend that renders provenance verification pages, for example `https://sondor-app-production.up.railway.app`. Read by `functions/verify/[id].js`. While unset, `/verify/<id>` answers a 502 saying verification is temporarily unavailable, never the site's 404. Not a `PUBLIC_` variable on purpose: it is read server side and never reaches a page. | **unset**, must be set before the backend's `PUBLIC_BASE_URL` is pointed at sondor.ai |

## Where things are decided once

- **Prices, tier names, trial length, cap, contact email:** `packages/design/src/config.ts`. Tier names are placeholders (`Basic`, `Premium`) pending the beta naming poll; rename there and nowhere else.
- **Palette and type scale:** `packages/design/src/styles/tokens.css`.
- **Tracking scripts:** `packages/design/src/components/Tracking.astro`. The only place a third-party tag may be added. Cloudflare Web Analytics is the only tag today.
- **Trial CTA destination:** `trial.url` in `config.ts`. Currently `https://sondor.app`; point it at the real signup route when it exists.
- **Legal text:** `sites/sondor-ai/src/pages/privacy.astro` and `terms.astro` mirror the Notion page verbatim. Edit Notion first, then mirror.

## Beta application form contract

The form POSTs JSON. The receiving endpoint (Railway) and the Notion database that stores rows do not exist yet; build them against this.

```
POST <PUBLIC_BETA_APPLY_ENDPOINT>
Content-Type: application/json
Accept: application/json

{
  "form_version": 1,
  "submitted_at": "2026-09-13T18:04:11.532Z",
  "page": "beta.sondor.ai",
  "name": "string, required, trimmed, 1..120",
  "email": "string, required, trimmed, lowercased, valid email, max 200",
  "source": "friend | facebook | instagram | youtube | other",
  "source_detail": "string, may be empty, required when source is other, max 300",
  "writing": "string, required, 1..600",
  "publishing": "string, required, 1..600",
  "commitment": true,
  "notes": "string, may be empty, max 2000"
}
```

Any 2xx is success. Anything else, a network error, or a 15-second timeout shows the error state and keeps the visitor's answers in the form. The browser never reads the response body. The endpoint must answer CORS preflight for `https://beta.sondor.ai` (and the pages.dev preview origin while reviewing) with `POST` and `Content-Type` allowed. A hidden honeypot field is never sent; a filled honeypot shows success without sending.

## Fonts

Self-hosted in `packages/design/src/fonts/`. Newsreader is instanced from the variable font (`@fontsource-variable/newsreader`, opsz 36) at weights 400 and 500 plus 400 italic; Hanken Grotesk ships as the latin variable font. Cormorant Garamond is not loaded because the wordmark is vector paths inside the logo SVG. To regenerate, see the fontTools snippet in `scripts/README-fonts.md`.

## Placeholders

Marked, dashed-border regions where real media drops in later. Each states its export size. Swap the `<Placeholder>` for an `<img>` or `<video>` at the same aspect ratio and the layout holds.

| Page | What | Size |
| --- | --- | --- |
| sondor.ai home | Screen-share clip of a full session | 1600 × 900, 16:9 |
| sondor.ai how-it-works (hidden, not built) | Topical map screenshot | 1600 × 1000, 16:10 |
| sondor.ai how-it-works (hidden, not built) | Finished piece + provenance page screenshot | 1600 × 1000, 16:10 |
| sondor.ai about | Founder photograph | 1200 × 1500, 4:5 |
| beta.sondor.ai | Founder photograph | 800 × 1000, 4:5 |
