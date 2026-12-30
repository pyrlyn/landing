// .github/workflows/lighthouse-nightly.yaml is generated from this file with `mise run ci:gen`; never edit the YAML
// by hand. It replaces the github-workflows-kt script lighthouse-nightly.main.kts.
package ci

import (
	shared "github.com/pyrlyn/ci/steps"
)

// Pinned Lighthouse CI CLI. Only CI runs it (npx); it is not a project dependency.
_lhciVersion: "0.15.1"
_lhciCmd:     "npx --yes --ignore-scripts @lhci/cli@\(_lhciVersion) autorun"

workflows: "lighthouse-nightly": {
	name: "lighthouse-nightly"
	// 03:00 UTC = 05:00 Kyiv in winter (UTC+2). GitHub cron is UTC-only, so in summer (UTC+3) it runs at 06:00 Kyiv.
	on: {
		schedule:          [{cron: "0 3 * * *"}]
		workflow_dispatch: {}
	}
	permissions: contents: "read"
	concurrency: {
		group:                "lighthouse-nightly"
		"cancel-in-progress": false
	}
	jobs: {
		// The committed workflows must be what ci/cue generates.
		config: {
			name:              "config / cue"
			"runs-on":         "ubuntu-latest"
			"timeout-minutes": _timeouts.config
			steps: [
				_commonSteps.checkout,
				_commonSteps.mise,
				_configStep,
			]
		}
		lighthouse: {
			name:              "Lighthouse CI"
			"runs-on":         "ubuntu-latest"
			needs:             ["config"]
			"timeout-minutes": _timeouts.lighthouse
			steps: [
				{name: "Checkout", uses: shared.#Actions.checkout.ref, with: "persist-credentials": "false"},
				_commonSteps.mise,
				{
					name: "Build site"
					// Production build env, served from the root so the audited URLs are /, /rtok/, /ketch/docs/getting-started/.
					env: {SITE_URL: "https://pyrlyn.dev", SITE_BASE: "/"}
					run: "mise run build"
				},
				{
					name: "Lighthouse (mobile)"
					run:  "\(_lhciCmd) --config=lighthouserc.mobile.json"
				},
				{
					name: "Lighthouse (desktop)"
					run:  "\(_lhciCmd) --config=lighthouserc.desktop.json"
					if:   "${{ !cancelled() }}"
				},
				{
					name: "Upload Lighthouse reports"
					uses: shared.#Actions.uploadArtifact.ref
					with: {
						name:                "lighthouse-reports"
						path:                ".lighthouseci/"
						"if-no-files-found": "warn"
						"retention-days":    "14"
						// .lighthouseci is a dot-directory; upload-artifact skips hidden files by default.
						"include-hidden-files": "true"
					}
					if: "${{ !cancelled() }}"
				},
			]
		}
	}
}
