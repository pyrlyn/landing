---
title: Overview
tags:
  - landing
  - overview
---

# Overview

`pyrlyn/landing` holds the static website of the Pyrlyn organization, pyrlyn.dev: the product
catalog, one page per product, the product documentation, and the Support and Team pages. It is one
[Astro](https://astro.build) project at the repository root.

The look and the parts that other sites can use (page shell, header, footer, docs pages, cards,
terminal, support form and their scripts) come from `@pyrlyn/brand`. This repository holds what is
about pyrlyn.dev: the content, the catalog, the product visuals and the page copy. A second site in
the same style takes the same package, so a change to the shared design is made once, in the brand.

## Who it is for

- People who maintain the site: page templates, styles, browser scripts, deploy images.
- People who maintain a Pyrlyn product and need to know how its `docs/` folder becomes pages on
  pyrlyn.dev. See [[docs/Architecture#How product docs reach the site|How product docs reach the site]].

## Current state

What works today:

- The site builds to fully static output in `build/site` with no secret or token.
- It generates pages only for the products listed in `VISIBLE_PRODUCTS`
  ([`src/lib/site.ts`](../src/lib/site.ts)): `rtok`, `ketch` and
  `mailune`. Content for nine more products (`aulo`, `bindsmith`, `cox`, `kerf`, `runa`, `scull`,
  `stator`, `swarfr`, `weft`) is kept under `content/` but is hidden: no product page and no docs
  pages are generated for them.
- It keeps Mailune in the catalog with a short teaser page at `/mailune/` whose
  buttons lead to the Mailune site (`MAILUNE_URL`).
- CI type-checks, tests, builds and checks the site, build-checks both Docker images, and runs
  Lighthouse nightly.

Stated in the README:

- The site is deployed to production as a Docker Compose service, rolled out with
  Ansible from `pyrlyn/infra`.
- It replaced a Kotlin/JVM generator in 2026-12 and renders the same routes and HTML.

The standalone Mailune landing (`landings/mailune/`) was removed from this repository together with
the nested `landings/` folder; it had not been deployed. Its last version is in the git history.

One plan task is open: [plan/EA/task.md](../plan/EA/task.md), an early-access coming-soon site.
No code for it exists in this repository.

## Related Pyrlyn repositories

| Repository | Relation |
| --- | --- |
| Product repositories (`pyrlyn/ketch`, `pyrlyn/cox`, and others) | Source of the Markdown under `content/`. A `sync-docs.yml` workflow in the product repository pushes its `docs/` folder here. |
| `pyrlyn/brand` | The theme, components and scripts of the site, installed as `@pyrlyn/brand`. |
| `pyrlyn/backend` | Landing API for plans and the Pro wishlist, called from the browser when the site is built with `API_URL`. |
| `pyrlyn/infra` | Builds and deploys the images; holds the Ansible playbooks. |
| `pyrlyn/.github` | Shared Renovate config that [`renovate.json`](../renovate.json) extends. |
| `pyrlyn/support` | The Support page opens a prefilled GitHub issue there. |

The build needs only `pyrlyn/brand`, as a package: all content is already in this repository.
