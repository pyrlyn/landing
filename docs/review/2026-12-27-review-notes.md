---
title: Review notes (Dec 27)
tags:
  - landings
  - research
---

# Review notes (Dec 27)

Third review pass on `main` at `786fd90`: the shared libraries in `landings/pyrlyn/src/lib` (HTML guards, the docs renderer, config, CSS minifier) and the client scripts in `src/scripts` (search, error route); the `mailune` copies were compared with the `pyrlyn` ones. No bugs found. Merging to `main` deploys nothing: the push workflow runs the tests and a Docker build with `push: false`.

## `?__throw=1` ships to production

`src/scripts/error-route.ts` throws once on load when the query has `__throw=1`, which sends the visitor to `/500.html`. Anyone can post a link to any page with that query and it opens as an error page. Suggest enabling the hook only in a test build (an `import.meta.env` flag) or only on a preview host.

## Search highlighting can mark the wrong letters

`highlight` in `src/scripts/search.ts` finds the query in `text.toLowerCase()` and slices the original `text` at the same index. `toLowerCase()` can change the length (`İ` becomes `i̇`, two code units), so in a title such as `İstanbul` a search for `stan` marks `tanb`. Suggest comparing with a case fold that keeps the length (for example `toLocaleLowerCase` per character, or a map from folded to original offsets), with a test.

## Two copies of the same scripts

Most files in `landings/pyrlyn/src/lib` and `src/scripts` are byte-identical copies in `landings/mailune` (`html.ts`, `docs.ts`, `search.ts`, `error-route.ts` and others); seven library files already differ, some on purpose. A fix to one copy is easy to miss in the other. Suggest a shared workspace package, or a check that the shared files stay identical.
