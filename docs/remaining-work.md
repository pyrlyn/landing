---
title: Remaining work
tags:
  - landing
  - plan
---

# Remaining work

As of 2026-12-31 the site is an Astro project at the repository root. It takes the shared theme from
`@pyrlyn/brand` ([#66](https://github.com/pyrlyn/landing/pull/66)), has the second version of the
company home page ([#69](https://github.com/pyrlyn/landing/pull/69)) and a manual Cloudflare static
workflow ([#70](https://github.com/pyrlyn/landing/pull/70)). Tests pass on `main`. Every run of the
Cloudflare workflow so far was a build without a deploy, so that hosting path has not been used yet.

This note lists what is left. Details stay in the linked notes, files and issues.

## P1: needed for the current site to be live

- [ ] **Publish the current site.** Choose the hosting for this version, publish it and verify it.
  Done when a preview version is checked, the checked version serves `pyrlyn.dev`, and the way back
  is written down. Source: [[cloudflare-static]], and the
  [last run](https://github.com/pyrlyn/landing/actions/runs/53005810996), where the deploy job was
  skipped.

## P2: planned scope

- [ ] **Turn on the newsletter form in production.** The form is off until the public Turnstile key
  is set, the subscription endpoint accepts this site and the consent migration is applied. Done when
  a production build has the form on and a test subscription is confirmed end to end. Source:
  [[cloudflare-static]], [README](../README.md#environments-and-newsletter-interest).
- [ ] **Move the reusable parts of the home page to the brand.** In progress. The home page styles,
  header, footer and newsletter form exist only here, while [AGENTS.md](../AGENTS.md) says that a part
  another site could use belongs in the brand. Done when another site can import them from
  `@pyrlyn/brand` and this repository keeps only its content and copy. Source:
  [landing-v2.css](../src/styles/landing-v2.css),
  [LandingV2Header.astro](../src/components/LandingV2Header.astro),
  [LandingV2Footer.astro](../src/components/LandingV2Footer.astro),
  [NewsletterForm.astro](../src/components/NewsletterForm.astro).
- [ ] **Move the brand pin from a commit to a release tag.** Done when `package.json` names a tag of
  `@pyrlyn/brand` that holds the shared site theme. Depends on that release. Source:
  [package.json](../package.json).
- [ ] **Refresh or remove the hidden product pages.** Twelve products have a file in
  `content/projects`, three are shown. Some hidden files use names that are no longer in the catalog.
  Done when every file is either shown and current, or removed. Source:
  [content/projects](../content/projects), [projects.json](../src/data/projects.json).
- [ ] **Decide on the placeholder Pro tiers.** The tiers in the source are marked as placeholders and
  are not an offer. Done when the owner has chosen to remove them or to replace them. Source:
  [site.ts](../src/lib/site.ts).
- [ ] **Describe the site as it is now.** Some notes and comments still describe a documentation sync
  that was removed in [#67](https://github.com/pyrlyn/landing/pull/67), and the notes do not cover the
  new home page or the environment configuration. Done when [[docs/Architecture|Architecture]],
  [[docs/Overview|Overview]], [[Modules]] and [[Build]] match the code.

## P3: polish

- [ ] **Cover browser behaviour in CI again.** Menus, search, the newsletter form and the plans widget
  have no browser tests since the previous suite was removed. Done when a small browser suite runs on
  pull requests. Source: Limitations in the [README](../README.md).
- [ ] **Check the catalog links.** The catalog links to one site per project and nothing checks that
  they respond. Done when a scheduled check reports broken links. Source:
  [projects.json](../src/data/projects.json).
- [ ] **Close the old early access plan.** [plan/EA/task.md](../plan/EA/task.md) describes a page that
  is no longer in this repository. Done when the file is removed and
  [[docs/Home|the vault map]] no longer calls it open.
- [ ] **Fill small catalog gaps.** Viewlith has no logo and the Ketch page names an older prerelease.
  Source: [projects.json](../src/data/projects.json),
  [ketch.md](../content/projects/ketch.md).

## In progress

- No pull request is open.
- [#53](https://github.com/pyrlyn/landing/issues/53) lists the pending dependency updates.
