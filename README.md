<h1><picture><source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg"><img src="assets/logo.svg" width="32" height="32" align="absmiddle" alt=""></picture> landing</h1>

The static site for [pyrlyn.dev](https://pyrlyn.dev), built with [Astro](https://astro.build). It replaced a Kotlin/JVM
generator (kotlinx.html, kotlin-css, Kotlin/JS) in 2026-12 and renders the same routes, HTML, CSS and assets: every page
of the Astro build was compared with the Kotlin output and matches it (see "Migration notes" below).

- **Theme:** the look and the shared parts come from [`@pyrlyn/brand`](https://github.com/pyrlyn/brand) (`landing/`):
  tokens, stylesheets, the page shell, header, footer, menus, docs pages, terminal, support form and the browser scripts
  behind them. Change them there, so that every site on the theme changes together. See "Brand theme" below.
- **Pages:** `src/pages/` (`.astro`), on the brand's components. `src/layouts/Base.astro` and `DocsLayout.astro` pass
  this site's data to the brand's shell, and `src/components/` holds the parts only this site has. Output is fully static
  (`output: "static"`), one `index.html` per route.
- **Content:** `content/projects/*.md` (local product marketing). Product docs link to their own repositories; the site-authored Ketch guide remains. Markdown is parsed only at build
  time with [marked](https://marked.js.org) (`src/lib/sections.ts`, `src/lib/docs.ts`), sanitised by `src/lib/html.ts`
  and baked into the HTML. No Markdown parser ships to the browser (`mise run check` fails if one does).
- **Data:** `src/data/*.json` (showcase demos and flows, docs overviews and navigation), `src/lib/site.ts` (per-product
  product facts: themes, release status, licenses, Pro placeholders, visible products).
- **CSS:** the theme's sheets, then this site's own plain CSS in `src/styles/`, minified at build time
  (`src/lib/css.ts`) and inlined into each page. Docs, Support and Team pages add the theme's sheet for that page.
- **JS:** TypeScript in `src/scripts/`, bundled by Astro/Vite into `/_assets/`. `site.ts` is the entry: it starts the
  theme's script (menus, theme, header pin, copy buttons, reveals, terminals, docs nav and TOC, search, team photo,
  error routing), then this site's visuals, carousels and the audience toggle. Two chunks load lazily: `intro.ts`
  (the WebGL intro sweep, only on hero pages when motion is allowed) and `plans.ts` (plans and the wishlist form, only
  on a site built with `API_URL`; without it the chunk is not built). Pages are fully pre-rendered and work without JS;
  the scripts only enhance them.
- **Font:** Satoshi from the Fontshare CDN, preloaded with `font-display: swap`.

Notes about the repository (overview, architecture, the content pipeline, build and usage) are kept as an Obsidian vault
that starts at [`docs/Home.md`](docs/Home.md).

## Commands

Tools come from `mise.toml` (Node, pnpm and the CUE CLI): run `mise install` once. No token or secret is needed.

```sh
mise run dev        # dev server with hot reload on http://localhost:4321
mise run build      # pnpm install --frozen-lockfile, then build the static site into build/site
mise run preview    # build, then serve build/site on http://localhost:4321
mise run typecheck  # astro sync, then tsc (TypeScript in .astro and .ts files)
mise run test       # unit tests (node --test, tests/*.test.ts)
mise run check      # build, then check the output: metadata, internal links, sitemap, raw Markdown, shipped JS
mise run ci         # type-check, unit tests, static build and output checks
```

The same scripts exist in `package.json` (`pnpm dev`, `pnpm build`, `pnpm preview`, `pnpm typecheck`, `pnpm test`,
`pnpm check`) if Node and pnpm are already on your PATH.

## Brand theme

`package.json` pins `@pyrlyn/brand` to a commit of the public [pyrlyn/brand](https://github.com/pyrlyn/brand) repository,
so an install needs no token. The site imports it by its `./landing/*` exports, for example
`@pyrlyn/brand/landing/astro/SectionHead.astro` or `@pyrlyn/brand/landing/scripts/dom.ts`. To take a newer theme:

```sh
pnpm add "@pyrlyn/brand@github:pyrlyn/brand#<commit>"
mise run ci
```

A part that a second site could use belongs in the brand, not here. Keep here only what is about pyrlyn.dev: the
catalog, the product visuals and demos, the ring carousel, the intro, the plans widget and the page copy.

## Backend: plans and the wishlist

Plans and the wishlist come from the landing API of [pyrlyn/backend](https://github.com/pyrlyn/backend). The
browser calls it directly with `fetch` (`src/scripts/plans.ts`); no generated client and no package token are needed.

- With `API_URL` set, each product page with a Pro tier carries `data-plans`/`data-api` and a `<template>` of a tier
  card; the site script loads the plans chunk on idle. It calls `GET /v1/projects/{slug}/plans` and swaps the
  placeholder tiers for the API's plans: a waitlist plan gets the join form, a free plan the install link, a paid plan
  on sale neither (the API has no checkout yet).
- The join form sends `POST /v1/projects/{slug}/waitlist` with `{"email": ...}` and reports success, an invalid
  address (400), a closed wishlist (404), rate limiting (429) and an unreachable API.
- Without `API_URL`, without JS, or when the API fails or does not know the product (404), the placeholder tiers stay,
  with the disabled "Join the Pro wishlist" button.

## Checks and CI

- `tests/e2e/` and `tests/visual/`: browser behavior and full-page visual comparison of the exact prebuilt
  static artifact, through the pinned [landing-kit](https://github.com/pyrlyn/landing-kit). Both newsletter modes
  run in the same immutable official Playwright Linux/amd64 renderer; external requests are blocked except
  deterministic local mocks and the digest-verified existing Satoshi font. Ordinary CI never updates screenshots.
  Run `pnpm run test:browser-fixture` once and, after building, `PYRLYN_E2E_NEWSLETTER=disabled pnpm run test:e2e`
  and `PYRLYN_E2E_NEWSLETTER=disabled pnpm run test:visual` in that pinned renderer, or use `enabled` for a
  production newsletter build. Review and deliberately commit golden changes separately from code.
  Pyrlyn’s current company landing has a fixed dark palette, so the light and dark system-preference
  projects intentionally render byte-identical images for the same viewport and newsletter state. Both
  preferences are still exercised independently. The initial reviewed goldens were generated and compared
  in the [immutable renderer pilot run](https://github.com/pyrlyn/landing/actions/runs/53132357039).
- `tests/*.test.ts`: unit tests for the config, the HTML guards, doc links, SEO helpers and the plans formatting. The
  theme's own code (CSS minifier, search highlighter, base path) is tested in pyrlyn/brand.
- `scripts/check-site.ts` runs on the built output (no browser): title, description, canonical, Open Graph, `lang` and
  one `h1` on every page; every internal link, asset and sitemap URL resolves; error pages exist and `50x.html` equals
  `500.html`; docs prose has no raw Markdown; third-party scripts are non-blocking and the font URL is pinned; no
  Markdown parser in `/_assets/`; the plans chunk exists only with `API_URL`.
- `.github/workflows/test.yml` runs `mise run ci` and the browser gate, then builds and checks with a stub `API_URL`,
  builds the enabled production newsletter configuration and runs its browser gate, and build-checks both Docker images. It runs on pushes to `main` and once for a pull request, when it is opened or marked
  ready for review; comment `/ci` or `run ci` on the pull request to run it for the last commit.

## CI config

The workflows in `.github/workflows/` (`test.yml`, `docker-build.yml`, `ci-command.yml`, `lighthouse-nightly.yml`) are
generated from the CUE package in [`ci/cue/`](ci/cue/) and the shared rules of
[pyrlyn/ci](https://github.com/pyrlyn/ci): GitHub needs YAML on disk, but CUE is the source. Never edit the YAML by hand;
each file starts with a do-not-edit header.

```sh
mise install          # cue, from mise.toml
mise run ci:gen       # rewrite the workflows from ci/cue
mise run ci:check     # fail when a workflow differs from ci/cue
```

The `config / cue` job of `test.yml` runs `mise run ci:check`. Action versions are pinned to commit SHAs in pyrlyn/ci and
`ci/cue/project.cue`; `bash ci/cue/gen.sh update` takes the newest pyrlyn/ci. `pnpm-lock.yaml` stays YAML: pnpm owns it.

## Lighthouse

`.github/workflows/lighthouse-nightly.yml` (generated from `ci/cue/lighthouse.cue`) runs Lighthouse CI
`@lhci/cli@0.15.1` nightly (03:00 UTC = 05:00 Kyiv in winter, 06:00 in summer) and on workflow_dispatch against `/`,
`/rtok/`, `/ketch/docs/getting-started/` with the budgets from `lighthouserc.{mobile,desktop}.json`; reports are uploaded as artifacts. Locally:

```sh
SITE_URL=https://pyrlyn.dev mise run build
npx --yes --ignore-scripts @lhci/cli@0.15.1 autorun --config=lighthouserc.mobile.json   # or .desktop.json
# After editing ci/cue/lighthouse.cue:
mise run ci:gen
```

## Environment

All variables are optional at build time (`src/lib/config.ts`, `astro.config.mjs`). Only public values belong here: the
Algolia key must be the search-only key.

| var | purpose |
|-|-|
| `SITE_URL` | canonical origin (default `https://pyrlyn.dev`) |
| `SITE_BASE` | path prefix (default `/`) |
| `GA_MEASUREMENT_ID` | GA4 (public fallback built in; `off` disables) |
| `POSTHOG_KEY`, `POSTHOG_HOST` | PostHog EU (public fallback built in; `off` disables) |
| `PERF_DEFER_ANALYTICS` | `0` loads analytics immediately (default: after load + idle) |
| `API_URL` | landing API for plans and the wishlist (empty means placeholders); see Backend above |
| `MAILUNE_URL` | the standalone Mailune site that `/mailune/` links to (default `https://mailune.app/`); see Mailune below |
| `ALGOLIA_APP_ID`, `ALGOLIA_SEARCH_KEY`, `ALGOLIA_INDEX` | header search (off when unset) |

Search Console is verified via a DNS TXT record, so the site needs no meta tag.

## Deploy

Merging to `main` deploys nothing from this repository: CI builds the images but does not push them. The manual Cloudflare static workflow
checks and builds exactly one selected configuration, seals its static file set with a SHA-256 proof, runs compare-only
browser tests, verifies the proof again, and uploads distinct immutable artifacts for the checked site and its proof.
The pinned reusable deploy workflow validates the artifact IDs, source commit/run/attempt and ZIP digests and verifies
the exact extracted bytes with the reviewed landing-kit immediately before provider deployment. A build-only run
uploads the checked pair without a Cloudflare call; no visual baselines are generated or updated by deployment.

`Dockerfile` (build context = the repository root) builds the site with Node and pnpm and serves `build/site` with
`nginx:1.30-alpine` on port 80 (`docker/paas-nginx.conf`). That is the image [pyrlyn/infra](https://github.com/pyrlyn/infra)
builds for the Coolify/PaaS app still named `landing-kotlin` (context = the repository root, image `…/landing`, container
port 80, host port 8101 on the dev stand). `docker/static/Dockerfile` packs an already built `build/site` into the same
nginx image for the production Compose stack (tag `pyrlyn-landing-kotlin:<sha12>`). Neither image needs a build secret.
The output contract is unchanged: `build/site`, the same routes, `404.html` for misses and `50x.html` for upstream errors.

Build and run the PaaS image (needs a running Docker daemon):

```sh
docker build -t pyrlyn-landing .
docker run --rm -p 8080:80 pyrlyn-landing
# open http://localhost:8080
```

Pack an already built site for the production Compose stack:

```sh
mise run build
docker build --platform linux/amd64 -f docker/static/Dockerfile \
  --build-context conf=docker/static -t pyrlyn-landing-kotlin:<sha12> build/site
```

Limitations:

- The site is static: there is no server-side rendering, and `API_URL`, `SITE_URL` and the other variables are fixed at
  build time. Changing one means a rebuild.
- The plans widget needs the backend to allow the site's origin (CORS) for `GET` and `POST`.
- Browser behavior tests and screenshot comparisons are scoped to the published static artifact. They never
  submit a real subscription or contact Turnstile. See "Checks and CI".

## Mailune

Mailune is to have its own site at `https://mailune.app/`. This site keeps Mailune in the catalog, menu, footer and home
page, and keeps `/mailune/` as a short teaser in the usual product-page layout: `content/projects/mailune.md` carries a
trimmed copy, and the hero and closing CTAs ("Visit the Mailune site") link to `MAILUNE_URL`. `standaloneSites` in
`src/lib/config.ts` lists the products with their own site. The standalone Mailune landing that used to live in this
repository (`landings/mailune/`) was removed; its last version is in the git history.

## Layout

```
astro.config.mjs   static output into build/site, assets in /_assets/, 50x.html alias, plans flag
mise.toml          node, pnpm and cue, tasks
src/
  pages/           index, [slug]/ (product), [slug]/docs/ (docs index and pages), support, team, 404, 500,
                   sitemap-0.xml, sitemap-index.xml, robots.txt
  layouts/         Base.astro and DocsLayout.astro: this site's data on the brand's page shell
  components/      the parts only this site has (product visuals, ring carousel, pricing, products menu)
  lib/             config, catalog, content parsing, docs, SEO, analytics, site facts
  scripts/         browser TypeScript (site bundle, visuals, carousels, intro, plans)
  styles/          this site's own CSS, on top of the brand theme
  data/            JSON data
tests/             unit tests (node --test)
scripts/           check-site.ts (post-build checks)
content/           Markdown content
public/            static files copied as-is
docker/            nginx config and the static image
ci/cue/            source of the GitHub Actions workflows
docs/              notes about this repository (Obsidian vault, not published)
plan/              plan tasks
```

## Migration notes (Kotlin → Astro, 2026-12)

- Removed: the Gradle build (`build.gradle.kts`, `settings.gradle.kts`, `gradle/`, wrapper), the Kotlin generator
  (`src/main`, `src/test`), the Kotlin/JS bundles (`web/`, `web-intro/`, `web-plans/`, `kotlin-js-store/`), the Ktor
  preview and the Playwright for Java e2e suite (`e2e/`). The backend client package (`backend:landing-client`) and
  its `BACKEND_PACKAGES_TOKEN` are no longer used.
- Dependencies at the time: `astro` and `marked` at runtime; `@astrojs/ts-content-mapper`, `typescript` and `@types/node` for type checking.
- Comparison: both builds were rendered and compared page by page (DOM structure, attributes, text, inline CSS hash and
  inline scripts), with and without `API_URL`. Every page is identical except: the module script tag now points to
  Vite's hashed bundle and no longer carries `data-intro`/`data-plans` (the chunks are imported directly);
  boolean attributes render as `required=""` instead of `required="required"`. All static files (images, favicons,
  `robots.txt`, sitemaps) are byte-identical. The client bundle is about 25 KB instead of 37.5 KB.
- Before the e2e suite was removed, it was run once against the Astro output (both the plain and the `API_URL`
  build): all 20 tests passed.

## Production deploy notes (2026-11-03)

1. The first deploy attempt failed: the production site runs in a Docker Compose stack, not where the sites playbook expected.
2. The rollout was redone for that stack via Ansible ([pyrlyn/infra#22](https://github.com/pyrlyn/infra/pull/22)): first a `--check --diff` run, then the live run as the `deploy` user.
3. Canonical tags on the landing pages were already correct (each page points to itself), so no code changes were needed.
4. Other variants (the old Astro landing in pyrlyn-archive, the CV) were left untouched; only this landing was changed.

Those notes describe the Kotlin build this site had at the time. Since the move to Astro (2026-12) the output
directory, routes and HTML are unchanged, so the steps below apply with the new build command.


## Environments and newsletter interest

The company landing newsletter form records interest, not confirmed mailing-list membership.
No email or confirmation link is sent by the intake API. The explicit consent checkbox is for
storage and processing of the address for newsletter interest; submitting does not prove address ownership.

- Default builds, `PYRLYN_ENV=test`, and production builds without an approved public widget key
  render the form disabled and do not load the Turnstile script.
- `PYRLYN_ENV=local` enables the loopback-only mock and public test widget, for synthetic fixtures.
- `PYRLYN_ENV=production` requires the canonical site and the exact
  `https://subscriptions.pyrlyn.dev/v1/subscriptions` endpoint. Enable only after the API accepts
  the Pyrlyn tenant, the `newsletter-interest-v1` migration is applied, and an approved real
  Turnstile widget/hostname site key is injected. Never use a test key or an unapproved widget.
  The manual Cloudflare workflow uses the public repository variable `PYRLYN_TURNSTILE_SITE_KEY`
  only for the explicit production mode; its preview and ordinary builds keep the form disabled.

### Contract

```json
{"email":"fixture@example.invalid","domain":"pyrlyn.dev","consent":true,"consent_version":"newsletter-interest-v1","website":"","turnstileToken":"<fresh-token>"}
```

The endpoint returns HTTP 202 with `{"ok":true}` for receipt only. The client uses fixed
error messages, omits credentials, rejects redirects, and resets Turnstile for a fresh retry.
No personal addresses are logged by the loopback mock. Mock fixtures use synthetic data only.
The newsletter lives directly below the home hero. After a valid email and explicit consent,
Subscribe loads Turnstile and starts one managed verification with interaction-only appearance.
No widget or vendor script loads before that click. A successful token submits automatically;
editing the email or withdrawing consent cancels a pending verification. A failure or timeout
requires a fresh click and token.

```sh
pnpm run mock:subscribe
PYRLYN_ENV=local pnpm run dev
```


### Site and how to deploy

- Site: https://pyrlyn.dev (production, Contabo host, Docker Compose stack in `/opt/sites/web/web`, service `landing`).
- Deploy is done with Ansible from [pyrlyn/infra](https://github.com/pyrlyn/infra) (playbook `web-landing-production.yml`, added in pyrlyn/infra#22):
  1. Build the site from the repository root: `mise run build` (output in `build/site`).
  2. Build the amd64 image with `docker/static/Dockerfile` (context = `build/site`, `--build-context conf=docker/static`, tag `pyrlyn-landing-kotlin:<sha12>`) and save it as a `.tar.gz`. Infra still has a copy of the nginx config under `web/landing-kotlin/`; the image itself is built from this repository.
  3. Check first: `CONTABO_HOST=<host> ANSIBLE_SSH_ARGS='-o IdentitiesOnly=yes' ansible-playbook -i inventory web-landing-production.yml -e confirm_production=production -e landing_image=pyrlyn-landing-kotlin:<sha> -e landing_image_tar=<path-to-tar.gz> --check --diff`
  4. If the check shows `failed=0` and only the landing changes, run the same command without `--check --diff`.
  5. Rollback: the same command with `-e landing_image=pyrlyn-landing:dev -e landing_image_tar=`.

### Credentials (values are never stored in this repo)

- Login (SSH username): set in pyrlyn/infra `inventory` as `ansible_user=deploy` (for the sites playbooks, `deploy_remote_user` in `sites/playbooks/deploy.yml`, default `deploy`).
- SSH: user `deploy` with the private key `~/.ssh/id_ed25519` on Ivan's Mac. Do not try other users: fail2ban bans the IP after a few failed logins.
- Ansible vault password: file `~/Grok/secrets/infra_vault_pass` on Ivan's Mac (mode 600), passed via `ANSIBLE_VAULT_PASSWORD_FILE`.
- `CONTABO_HOST`: see `deploy/deploy-contabo.md` in the cox repo; it is not stored in infra.

## Company landing data

The company landing (`/`) is generated by Astro from JSON data files. Counters (the projects total and each direction's count) are computed from these files, so they stay in sync when a project is added or removed.

| File | What it holds |
| --- | --- |
| `src/data/projects.json` | One entry per project: `id` and `name` (the repo slug), `category` (a direction `id`), `logo` (path under `public/`, or `null` when the project has no logo yet), and optional `url`. |
| `src/data/directions.json` | The six directions: `id`, titles, summaries, `icon`, `previewSlugs`, and `order`. |
| `src/data/principles.json` | The open-source principles. |
| `src/data/nav.json` | Header and mobile navigation links, the GitHub link, and the order of directions in the desktop and mobile project menus. |

`src/content.config.ts` loads the project, direction and principle files as Astro content collections and validates them with zod. `src/data/landing-v2.ts` joins them for the page, the projects menu and the footer.

A project's link is `https://<name>.pyrlyn.dev` unless the entry sets `url`. The `mailune` and `rtok` entries use their own domains (`https://mailune.app` and `https://rtok.dev`). Viewlith has no published website, so its entry links to its [public GitHub repository](https://github.com/pyrlyn/viewlith).

### Add a project

1. Put its logo at `public/logos/<name>.svg`, or set `"logo": null` if there is no logo yet.
2. Add an entry to `src/data/projects.json`, next to the other projects of its direction. Projects of one direction are listed in file order.

```json
{ "id": "example", "name": "example", "category": "developer-tools", "logo": "logos/example.svg" }
```

3. Add `"url": "https://example.com"` only when the project uses its own domain.
4. Run `pnpm run build`. An unknown `category`, a missing `id`, or an invalid `url` fails the build.
