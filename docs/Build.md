---
title: Build
tags:
  - landing
  - guide
---

# Build

Tools are managed with [mise](https://mise.jdx.dev). The versions and the minimum mise version are
in [`mise.toml`](../mise.toml).

| Tool | Used for |
| --- | --- |
| Node, pnpm | Building, testing and checking the site |
| `cue` | Generating and checking the workflows |

The site depends on `astro`, `marked` and `@pyrlyn/brand`, with `@astrojs/ts-content-mapper`,
`typescript` and `@types/node` for type checking; the versions are in
[`package.json`](../package.json). `@pyrlyn/brand` is pinned to a commit of the public
`pyrlyn/brand` repository. The Dockerfile repeats the Node and pnpm versions. `astro check` does not support TypeScript 7; type checking runs `tsc` with the Astro
content mapper instead. No token or secret is needed to build the site.

## Site tasks

Run these from the repository root.

```sh
mise install        # Node, pnpm and cue from mise.toml
mise run dev        # dev server with hot reload on http://localhost:4321
mise run build      # pnpm install --frozen-lockfile, then build into build/site
mise run preview    # build, then serve build/site on http://localhost:4321
mise run typecheck  # astro sync, then tsc --noEmit --runExternalCode
mise run test       # unit tests (node --test, tests/*.test.ts)
mise run check      # build, then check the output
mise run ci         # typecheck, test, build, check, in that order
```

The site scripts exist in `package.json` too (`pnpm dev`, `pnpm build`, `pnpm preview`,
`pnpm typecheck`, `pnpm test`, `pnpm check`).

## Checks on the built site

`pnpm run check` runs `scripts/check-site.ts` on `build/site`, without a browser. It fails when:

- `404.html`, `500.html` or `50x.html` is missing, or `50x.html` differs from `500.html`;
- a page lacks `lang`, a title, a meta description, a canonical link or Open Graph tags, or does
  not have exactly one `h1`;
- an internal link, asset or `srcset` URL does not resolve to a file in the output;
- a third-party script is blocking, a third-party stylesheet is render-blocking, or the font URL
  is not pinned;
- a docs page shows raw Markdown in its prose (a heading marker, a code fence, a Markdown link or
  a bold marker);
- the sitemap is missing or lists a page that does not exist, or `robots.txt` has no `Sitemap`
  line;
- a bundle in `/_assets/` contains a Markdown parser, or the plans chunk is present without
  `API_URL` (or absent with it).

## CI configuration

The workflows in `.github/workflows/` are generated from [`ci/cue/`](../ci/cue/). Never edit the
YAML by hand.

```sh
mise run ci:gen       # rewrite the workflows from ci/cue
mise run ci:check     # fail when a workflow differs from ci/cue
```

The shared rules and the generator come from [pyrlyn/ci](https://github.com/pyrlyn/ci) at the commit in
`ci/cue/revision`. `bash ci/cue/gen.sh update` takes the newest one and rewrites the workflows.

## What CI runs

| Workflow | Trigger | Jobs |
| --- | --- | --- |
| `test.yml` | Push to `main`; a pull request, once | `config / cue`: `mise run ci:check`. `typecheck`: `mise run typecheck`. `test`: `mise run ci`, then `pnpm run build && pnpm run check` again with `API_URL=https://api.e2e.test`. |
| `docker-build.yml` | `test.yml`, after the tests | `docker`: build the image from `Dockerfile`, run `mise run build`, build the image from `docker/static/Dockerfile`. Images are not pushed. |
| `lighthouse-nightly.yml` | 03:00 UTC daily, manual run | `config / cue`, then Lighthouse CI (`@lhci/cli@0.15.1`) with `lighthouserc.mobile.json` and `lighthouserc.desktop.json`; reports are uploaded as an artifact. |
| `ci-command.yml` | A `/ci` comment on a pull request | Starts `test.yml` for the last commit of the pull request |

`test.yml` runs in this order, and a failed job stops the rest: `config` and `typecheck`, then `test`,
then the Docker images. A pull request starts it once, when it is opened, reopened or marked ready for
review; drafts and later pushes start nothing. Comment `/ci` or `run ci` on the pull request to run it
for the last commit; this needs write access.

Every job runs at the repository root. The site image uses the root as its build context and the
static image uses `build/site`. Nothing in the build or in the images reads the `docs/` folder or
`.obsidian/`.

To run Lighthouse locally:

```sh
SITE_URL=https://pyrlyn.dev mise run build
npx --yes --ignore-scripts @lhci/cli@0.15.1 autorun --config=lighthouserc.mobile.json   # or .desktop.json
```

Dependency updates are proposed by Renovate with the shared config from `pyrlyn/.github`
([`renovate.json`](../renovate.json)).
