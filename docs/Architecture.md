---
title: Architecture
tags:
  - landing
  - architecture
---

# Architecture

The landing is a static Astro site (`output: "static"`). Everything is decided at build time:
content is read from Markdown and JSON in the project, rendered to HTML, and written to
`build/site` with one `index.html` per route. The built folder is served by nginx. There is no
server-side code at runtime.

## Components

```mermaid
flowchart LR
  subgraph products[Product repositories]
    pdocs["docs/**/*.md"]
    psite["docs/site.md"]
  end
  subgraph brand[pyrlyn/brand]
    theme["landing/ (theme, components, scripts)"]
  end
  subgraph repo[pyrlyn/landing]
    cproj["content/projects/PRODUCT.md"]
    data["src/data/*.json and src/lib/site.ts"]
    lib["src/lib (parse, render, sanitise)"]
    pages["src/pages, layouts, components"]
    out["build/site"]
    check["scripts/check-site.ts"]
  end
  pdocs -. "linked, not copied" .-> pages
  psite -. "manual reference only" .-> cproj
  cproj --> lib
  data --> lib
  lib --> pages
  theme -- "@pyrlyn/brand" --> pages
  pages -- "astro build" --> out
  out --> check
  out --> nginx["nginx image"]
  browser["Browser"] --> nginx
  browser -. "only when built with API_URL" .-> api["pyrlyn/backend landing API"]
```

## Build-time flow

1. **Configuration.** [`src/lib/config.ts`](../src/lib/config.ts) reads the
   environment once (`SITE_URL`, `SITE_BASE`, analytics IDs, Algolia keys, `API_URL`,
   `MAILUNE_URL`) and exports `CFG` plus the `url()` and `abs()` helpers that prefix every internal
   path. [`astro.config.mjs`](../astro.config.mjs) reads `SITE_URL`, `SITE_BASE`
   and `API_URL` itself to set Astro's `site`, `base` and the `__PLANS_ENABLED__` constant.
2. **Catalog.** `content/projects/*.md` is an Astro content collection
   ([`src/content.config.ts`](../src/content.config.ts)) validated by the zod
   schema in [`src/lib/project-schema.ts`](../src/lib/project-schema.ts).
   [`src/lib/catalog.ts`](../src/lib/catalog.ts) turns the entries into `Project`
   objects, keeps only `VISIBLE_PRODUCTS`, and fails the build when a visible product has no
   project file.
3. **Product pages.** `src/pages/[slug]/index.astro` splits the project body on its H2 headings
   ([`src/lib/sections.ts`](../src/lib/sections.ts)) and renders the `Overview`,
   `Features`, `Install`, `Usage examples` and `Links` sections into the page template.
4. **Docs pages.** [`src/lib/docs.ts`](../src/lib/docs.ts) loads every
   `content/docs/<product>/**/*.md` file as raw text with `import.meta.glob`, renders it with
   [marked](https://marked.js.org), and builds the navigation from
   [`src/data/docs-nav.json`](../src/data/docs-nav.json).
   `src/pages/[slug]/docs/index.astro` is the docs overview of a product and
   `src/pages/[slug]/docs/[doc].astro` is one docs page.
5. **Shell.** `src/layouts/Base.astro` passes the site's data to the brand's `SiteShell`: SEO tags
   and JSON-LD from [`src/lib/seo.ts`](../src/lib/seo.ts), analytics from
   [`src/lib/analytics.ts`](../src/lib/analytics.ts), the catalog menu, and the site's own CSS from
   [`src/lib/css.ts`](../src/lib/css.ts). `SiteShell` writes the head and inlines
   the theme's CSS and then the site's, both minified. No stylesheet request is needed for first
   paint.
6. **Browser scripts.** `src/scripts/site.ts` is the single entry that Astro and Vite bundle into
   `/_assets/`. It starts the brand's `initSite` and then this site's own parts. Two chunks load lazily: `intro.ts` (a WebGL intro) and `plans.ts` (the plans
   widget, built only when `API_URL` is set). Pages work without JavaScript; the scripts only
   enhance them.
7. **Output and checks.** `astro build` writes `build/site`. An integration in
   `astro.config.mjs` copies `500.html` to `50x.html` for nginx.
   [`scripts/check-site.ts`](../scripts/check-site.ts) then inspects the built
   files. See [[Build#Checks on the built site|Checks on the built site]].

## The theme

The theme is the `landing/` part of `@pyrlyn/brand`, imported by its `./landing/*` exports:

| Export | What it gives |
| --- | --- |
| `landing/astro/*.astro` | Page shell, header, footer, search, docs pages, cards, steps, FAQ, terminal, support form, error page and other components |
| `landing/lib/*.ts` | The theme's CSS as strings, the minifier, head scripts, icons, code blocks |
| `landing/scripts/*.ts` | Browser behaviour: `initSite` and the modules it starts |

The components take data and slots and know nothing about this catalog. What stays here is what only
pyrlyn.dev has: `src/components/`, `src/styles/` (its rules come after the theme's), the visuals,
carousels, intro and plans scripts.

> [!note]
> Node does not strip types from files under `node_modules`. A module that the unit tests import
> (`config.ts`, `html.ts`, `seo.ts`, `doc-links.ts`, `plans.ts`) must therefore not import the
> brand's `.ts` files.

## Design decisions

- **Markdown is parsed only at build time.** No Markdown parser ships to the browser, and
  `check-site.ts` fails the build if a bundle in `/_assets/` contains one.
- **Synced content is untrusted input.** Project front matter must pass the zod schema, link
  targets must be `http(s)` URLs, and raw HTML in Markdown goes through `safeHtml` in
  [`src/lib/html.ts`](../src/lib/html.ts), which keeps a short allowlist of tags
  and shows everything else as text.
- **Synced files are never edited here.** The next sync overwrites them. Facts the sync must not
  overwrite (themes, release status, licenses, placeholder Pro tiers, visible products) live in
  [`src/lib/site.ts`](../src/lib/site.ts). Product names are capitalised in prose
  at build time by [`src/lib/names.ts`](../src/lib/names.ts) instead of by editing
  the copies.
- **The theme comes from `@pyrlyn/brand`, pinned to a commit.** Sites in this style share one theme
  instead of copies of it, and a change in the brand reaches this site only when the pin moves. The
  repository is public, so the images build without a token.
- **The plans widget is optional.** Without `API_URL`, without JavaScript, or when the API fails,
  the placeholder tiers stay on the page.

## How product docs reach the site

Product documentation lives in each repository. The catalog uses verified links to the source
documentation folders; it does not mirror their Markdown. `content/projects/<product>.md` is
local marketing copy. See [content/projects/README.md](../content/projects/README.md) and
[content/docs/README.md](../content/docs/README.md).

The only locally authored guide is Ketch getting started, retained with its overview and navigation.
`src/data/docs-nav.json` lists that guide. Mirrored documentation routes are no longer generated
or included in the sitemap.

### What the docs renderer supports

Docs are rendered by marked with `gfm: true` and the custom renderer in `src/lib/docs.ts`.

| Feature | Behaviour |
| --- | --- |
| YAML front matter | A leading `---` block is removed before rendering (`src/lib/doc-source.ts`). No key in it is read: not `title`, not `tags`. The block must be the first thing in the file and use LF line endings. |
| Page title | The first line that starts with `# `. It is removed from the body and shown as the page `h1`. Without one, the tab title from `docs-nav.json` is used, then the file path. |
| Headings | Rendered with GitHub-style ids and never higher than `h2`, because the page title is the only `h1`. Levels 2 and 3 form the on-page table of contents. |
| Relative Markdown links | A link to another doc that has a page becomes a link to that page, with its `#anchor` kept. The path must match the file name exactly, including case. Any other relative link (source files, excluded docs, folders) points to GitHub at the synced commit. |
| In-page links | `[text](#id)` is kept when the id exists on the page, otherwise shown as plain text. |
| Images | A relative image is loaded from `raw.githubusercontent.com` at the synced commit; an absolute `http(s)` image is used as written. |
| Tables | GFM tables, wrapped in a scrollable region. |
| Code fences | Rendered as a code block with a copy button and a language label. Shell languages get comment highlighting. |
| Callouts | A blockquote that starts with `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]` (any case) becomes a labelled callout. Every other blockquote is rendered as a plain note callout. |
| Raw HTML | Only `br`, `kbd`, `sub`, `sup`, `details`, `summary`, `b`, `i`, `em`, `strong` and `code`, without attributes (a bare `open` on `details` is allowed). `<a name="x"></a>` becomes an anchor target. Comments are dropped. Every other tag is shown as text. |

Not supported:

- **Wiki-links.** `[[Note]]`, `[[Note#Heading]]` and `[[Note|text]]` are not links for marked.
  They appear on the page as literal text, and `check-site.ts` does not report them. Inside a
  table, the `|` of `[[Note|text]]` is read as a column separator and breaks the row.
- **Embeds.** `![[file]]` appears as literal text.
- **Mermaid.** A `mermaid` code fence is shown as a code block, not as a diagram.
- **Other callout types.** `[!info]`, `[!example]` and similar are not recognised; the marker
  stays in the text. A title after the marker (`[!warning] Careful`) is not treated as a title.
- **Front matter values.** Nothing in a doc's front matter changes its title, order or
  visibility. Those come from the first `# ` heading and from `docs-nav.json`.

### Front matter of project pages

`content/projects/<product>.md` (the copy of `docs/site.md`) is different: its front matter is
read and validated. The keys are `title`, `tagline`, `repo`, `install`, `version` and `accent`
(required), and `homepage`, `install_alternatives`, `status`, `accent2`, `accentLight`,
`pro_price`, `featured`, `order` and `language` (optional). A missing or malformed required key
fails the build. Keys outside the schema are not used by any page. The body must use the H2
sections named in [content/projects/README.md](../content/projects/README.md);
it is rendered with the simpler marked setup in `src/lib/sections.ts`, which has the same limits
for wiki-links and embeds.
