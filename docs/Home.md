---
title: Landing documentation
tags:
  - landing
  - moc
---

# Landing documentation

Notes about the `pyrlyn/landing` repository: the static site for pyrlyn.dev. These notes are not
published by the site. The Markdown that it publishes lives in `content/` and is not part of this
vault's notes.

## Start here

- [[docs/Overview|Overview]]: what the repository holds, its current state, and the other Pyrlyn
  repositories it works with.
- [[docs/Architecture|Architecture]]: how the site is built, what comes from the
  brand, and how documentation from product
  repositories reaches pyrlyn.dev.
- [[remaining-work|Remaining work]]: what is left to do, by priority.

## Reference

- [[Modules]]: each folder, its entry points and what it depends on.
- [[docs/Architecture#What the docs renderer supports|What the docs renderer supports]]: the
  Markdown features and front matter keys supported by the local renderer.

## Guides

- [[Build]]: toolchain, build, test and check commands, and what CI runs.
- [[cloudflare-static]]: temporary portable static hosting and migration back to Pyrlyn infrastructure.
- [[docs/Usage|Usage]]: running the site locally, build-time configuration, Docker images, and
  adding a product.

## Root files

- [README.md](../README.md): the site in detail (commands, brand theme, environment, CI config,
  deploy, migration notes).
- [content/projects/README.md](../content/projects/README.md) and
  [content/docs/README.md](../content/docs/README.md): the content contract for local marketing pages and documentation links.
- [plan/EA/task.md](../plan/EA/task.md): the open plan task.
- [AGENTS.md](../AGENTS.md): working rules for this repository.

## Reviews

- [[2026-12-27-review-notes|Review notes (Dec 27)]]: remarks from the third review pass.
