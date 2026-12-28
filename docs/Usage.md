---
title: Usage
tags:
  - landing
  - guide
---

# Usage

How to run the site, configure a build, build the images, and make the common content changes.
Toolchain and checks are in [[Build]].

## Run the site locally

```sh
mise install
mise run dev            # http://localhost:4321
```

`mise run build` writes the static site to `build/site`; `mise run preview` builds and serves it.

## Build-time configuration

Every variable is optional and is fixed at build time: changing one means a rebuild. Only public
values belong in them; the Algolia key must be the search-only key.

| Variable | Purpose |
| --- | --- |
| `SITE_URL` | Canonical origin. Default `https://pyrlyn.dev`. |
| `SITE_BASE` | Path prefix. Default `/`. |
| `GA_MEASUREMENT_ID` | GA4 ID. A public fallback is built in; `off` disables it. |
| `POSTHOG_KEY`, `POSTHOG_HOST` | PostHog key and host. A public fallback is built in; `off` disables it. |
| `PERF_DEFER_ANALYTICS` | `0` loads analytics at once. Default: after load and idle. |
| `API_URL` | Landing API for plans and the wishlist. Empty keeps the placeholder tiers. |
| `ALGOLIA_APP_ID`, `ALGOLIA_SEARCH_KEY`, `ALGOLIA_INDEX` | Header search. Off when the ID or key is unset. |
| `MAILUNE_URL` | The Mailune site that `/mailune/` links to. Default `https://mailune.app/`. |

The values are read in `src/lib/config.ts` and `astro.config.mjs`.

## Docker images

There are two Dockerfiles. Run the commands from the repository root.

```sh
# Build the site inside the image and serve it with nginx
docker build -t pyrlyn-landing .          # listens on port 80
docker run --rm -p 8080:80 pyrlyn-landing
```

`docker/static/Dockerfile` packs an already built `build/site` into the same nginx base:

```sh
mise run build
docker build --platform linux/amd64 -f docker/static/Dockerfile \
  --build-context conf=docker/static -t pyrlyn-landing-kotlin:<sha12> build/site
```

The deploy playbook expects the tag `pyrlyn-landing-kotlin:<sha12>`. Deploy steps are in
[README.md](../README.md).

## Change the look

The theme is `@pyrlyn/brand`, and every site in this style uses it. Decide first where a change
belongs:

- A colour, a shared component, the header, footer, docs pages or their scripts: change
  `themes/landing/` in `pyrlyn/brand`, then take the new commit here with
  `pnpm add "@pyrlyn/brand@github:pyrlyn/brand#<commit>"` and run `mise run ci`.
- A part that only pyrlyn.dev has (product visuals, the ring carousel, the intro, page copy):
  change it in `src/`.

What comes from where is in [[docs/Architecture#The theme|Architecture]].

## Change product content

The files under `content/projects/` and `content/docs/` are copies. Change the source and let
the sync bring it here:

- A product page: edit `docs/site.md` in the product repository.
- A docs page: edit the file in the product repository's `docs/` folder.

What the renderer accepts is listed in
[[docs/Architecture#What the docs renderer supports|What the docs renderer supports]]. The files
that are written for this site by hand, or copied by hand, are listed in
[content/projects/README.md](../content/projects/README.md) and
[content/docs/README.md](../content/docs/README.md).

## Change the docs navigation

Edit [`src/data/docs-nav.json`](../src/data/docs-nav.json). Each
product has:

- `groups`: a list of `{ "label", "items" }`. An item is `{ "file", "title" }` for a synced file
  (path relative to the product's `docs/` folder) or `{ "page", "title", "summary" }` for a page
  written in this site. An item may carry a `summary` that replaces the first paragraph on cards.
- `exclude`: a map from a file, or a folder prefix ending in `/`, to the reason it has no page.

A synced file that is in neither list still gets a page in a trailing "More" group.

## Show or hide a product

A product appears on the site when all of these hold:

1. `content/projects/<product>.md` exists with valid front matter.
2. The product is in `VISIBLE_PRODUCTS` in
   [`src/lib/site.ts`](../src/lib/site.ts).
3. The product has a category in `PRODUCT_CATEGORY` in the same file. Without one it is shown in
   the last category.

Themes, release status, license wording and placeholder Pro tiers of a product are in the same
file. The build fails when a product in `VISIBLE_PRODUCTS` has no project file.
