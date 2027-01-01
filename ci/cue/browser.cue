// Same immutable official renderer for baseline capture and every comparison.
// The rendered site is always the checked, prebuilt static artifact.
package ci

_browserImage: "mcr.microsoft.com/playwright@sha256:6e4815b5ff11cda4a541946976a4d75be8ad3aa034198628327e1e251067d79e"

_browserFixture: {
	name: "Prepare digest-pinned existing font fixture"
	run:  "mise exec -- pnpm run test:browser-fixture"
}

_browserDisabled: {
	name: "Functional and visual browser checks (newsletter disabled)"
	env: PYRLYN_E2E_NEWSLETTER: "disabled"
	run: "mise exec -- pnpm run test:e2e && mise exec -- pnpm run test:visual"
}

_browserEnabled: {
	name: "Functional and visual browser checks (newsletter enabled)"
	env: PYRLYN_E2E_NEWSLETTER: "enabled"
	run: "mise exec -- pnpm run test:e2e && mise exec -- pnpm run test:visual"
}

_buildProductionBrowser: {
	name: "Build and check production newsletter configuration"
	env: {
		PYRLYN_ENV:         "production"
		TURNSTILE_SITE_KEY: "${{ vars.PYRLYN_TURNSTILE_SITE_KEY }}"
	}
	run: """
		set -euo pipefail
		[[ -n "$TURNSTILE_SITE_KEY" ]] || { echo "Missing approved public PYRLYN_TURNSTILE_SITE_KEY" >&2; exit 1; }
		mise exec -- pnpm run build
		mise exec -- pnpm run check
		"""
}
