---
title: Temporary Cloudflare static hosting
tags:
  - landing
  - deployment
---

# Temporary Cloudflare static hosting

Landing remains a provider-independent Astro static build in `build/site`.
The regular test and container workflows remain unchanged. The additional
`cloudflare static` workflow is manual-only on main and uses the shared
[pyrlyn/ci deployment guide](https://github.com/pyrlyn/ci/blob/main/docs/cloudflare-static.md).

Before enabling deployment, configure an existing dedicated assets-only Worker,
repository variables `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_WORKER_NAME`, and
the dedicated repository secret `CLOUDFLARE_STATIC_API_TOKEN`. Leave the existing
origin and domain mappings in place. No credentials belong in the generated site.

The workflow runs the existing checks with `mise run ci`, including typechecks,
tests, static build and link checks. Only its checked same-run build artifact
can reach the deploy job. Select `preview` to upload a version without shifting
traffic; inspect the version URL and confirm at least the home, product and
documentation routes, static assets, 404 status and canonical links.

The production domain remains `https://pyrlyn.dev`. Once the exact candidate is
verified, promote the reviewed version, then attach `pyrlyn.dev` and
`pyrlyn.com` to that same Worker. Preserve the current canonical tags and record
both zones' existing web settings before cutover. Keep existing email and other
non-web DNS records unchanged. If anything fails, restore the prior web
origin/domain settings or promote the prior Worker version. The selected static
artifact can always be deployed to the eventual Pyrlyn infrastructure instead.

Build-time API behavior is unchanged: if a public API URL is intentionally
required, configure and test that value separately before switching traffic.
Hosting the frontend does not provision or move the API.

The newsletter form is disabled in preview and ordinary builds. For explicit
`production`, configure the public repository variable
`PYRLYN_TURNSTILE_SITE_KEY` only after the approved widget allows `pyrlyn.dev`,
the canonical subscription endpoint accepts this tenant, and the consent
migration is applied. The production job rebuilds and rechecks with
`PYRLYN_ENV=production`; missing or invalid public keys stop the job before
upload. No Turnstile secret is used by the static build. See the
[newsletter contract in README](../README.md#environments-and-newsletter-interest).

Set the optional manual `build_only` input to true to build and check the
selected mode without calling Cloudflare. The checked artifact
`static-site-<commit SHA>` is available from that run for seven days. This mode
never uses the deployment secret or changes live traffic; the caller must
independently verify the exact artifact before deploying it. The default
`build_only=false` preserves the existing manual deploy behavior.
