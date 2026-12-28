---
title: Modules
tags:
  - landing
  - module
---

# Modules

The repository is one site project and the tooling that generates its CI workflows. How the parts of
the site work together is in [[docs/Architecture|Architecture]].

| Path | What it is |
| --- | --- |
| [`src/`](../src/) | The pyrlyn.dev site |
| [`content/`](../content/) | Published Markdown |
| [`public/`](../public/) | Static files copied as they are |
| [`tests/`](../tests/), [`scripts/`](../scripts/) | Unit tests and the check of the built output |
| [`docker/`](../docker/) | nginx configs and the static image |
| [`ci/cue/`](../ci/cue/) | CUE source of the GitHub Actions workflows |
| [`plan/`](../plan/) | Plan tasks |
| [`docs/`](.) | These notes |

## Site

An Astro project that depends on `astro`, `marked` and `@pyrlyn/brand`. The brand's part is described
in [[docs/Architecture#The theme|The theme]].

### Pages (`src/pages/`)

| File | Route |
| --- | --- |
| `index.astro` | `/`, the catalog home |
| `[slug]/index.astro` | `/<product>/`, one page per visible product |
| `[slug]/docs/index.astro` | `/<product>/docs/`, the docs overview of a product |
| `[slug]/docs/[doc].astro` | `/<product>/docs/<slug>/`, one docs page |
| `support.astro` | `/support/`, a form that opens a prefilled GitHub issue |
| `team.astro` | `/team/` |
| `404.astro`, `500.astro` | Error pages; the build also writes `50x.html` |
| `robots.txt.ts`, `sitemap-index.xml.ts`, `sitemap-0.xml.ts` | Robots file and sitemap, from `src/lib/routes.ts` |

### Layouts and components

- `src/layouts/Base.astro`: this site's data on the brand's page shell (head, header, search, main,
  footer).
- `src/layouts/DocsLayout.astro`: the docs pages on the brand's `DocsPage` (sticky docs navigation,
  optional table of contents, previous and next links).
- `src/components/`: the parts only this site has: `RingCarousel.astro` (home hero),
  `PlanTemplate.astro` and `ProWishlist.astro` (pricing), and product visuals such as
  `CodeGraph.astro` and `KetchRoute.astro`. `ProductsMenu.astro`, `Picture.astro` and
  `ProLabel.astro` are thin wrappers that pass this site's data to a brand component.

### Library (`src/lib/`)

| File | Purpose |
| --- | --- |
| `config.ts` | Build-time configuration from the environment; `url()` and `abs()` path helpers |
| `site.ts` | Site-owned product facts: visible products, categories, themes, release status, licenses, placeholder Pro tiers |
| `project-schema.ts` | zod schema of the project front matter |
| `catalog.ts` | Reads the `projects` collection into `Project` objects; ordering, categories, accents |
| `sections.ts` | Splits a project body into sections; parses features, usage examples and links |
| `docs.ts` | Loads, filters and renders synced docs; builds groups, slugs, table of contents |
| `doc-source.ts` | Strips front matter and extracts the title of a doc |
| `html.ts` | Sanitisers for HTML and link targets that come from synced Markdown |
| `names.ts` | Capitalises product names in prose, keeps them lowercase as commands |
| `data.ts` | Typed access to `src/data/*.json` |
| `routes.ts` | Every indexable path, for the sitemap |
| `seo.ts` | Meta text and schema.org JSON-LD |
| `css.ts` | This site's own CSS, minified for the page shell |
| `analytics.ts` | Inline analytics bootstrap |
| `product-copy.ts` | Hero copy |
| `doc-links.ts` | Resolves relative links in synced docs |

### Other folders

- `src/data/`: `showcase.json` (demos and flows), `docs-overview.json` (docs overview copy),
  `docs-nav.json` (docs navigation and exclusions).
- `src/scripts/`: browser TypeScript. `site.ts` is the entry; it starts the brand's scripts and then
  `visuals.ts`, `carousels.ts` and `audience.ts`. `intro.ts` and `plans.ts` are lazy chunks.
- `src/styles/`: this site's own CSS, on top of the theme.
- `content/`: published Markdown, mostly synced from product repositories. Do not edit it here.
- `public/`: static files copied as they are (product images, brand assets, favicons).
- `docs/screenshots/`: screenshots of earlier changes. `.dockerignore` excludes `docs/` from the
  image build.
- `tests/`: unit tests run with `node --test` (`config`, `html`, `doc-links`, `seo`, `client`).
- `scripts/check-site.ts`: checks on the built output.
- `docker/`: nginx configs and the static image.

## CI configuration

Path: [`ci/cue/`](../ci/cue/). A CUE package (`github.com/pyrlyn/landing/ci@v0`, CUE language
version `v0.18.0`) on top of [pyrlyn/ci](https://github.com/pyrlyn/ci), which holds the
shared rules, the common action pins and the workflow schema.

| File | Content |
| --- | --- |
| `timeouts.cue` | Job timeouts |
| `project.cue` | Action pins that only this repository uses |
| `steps.cue` | Shared steps, the config check step |
| `test.cue` | The `test` workflow |
| `docker_build.cue` | The `docker-build` workflow |
| `ci-command.cue` | The `ci-command` workflow |
| `lighthouse.cue` | The `lighthouse-nightly` workflow |
| `revision`, `gen.sh` | The commit of pyrlyn/ci in use, and the script that generates or checks the YAML |

The commands that run these are in [[Build#CI configuration|Build]].
