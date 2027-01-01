// TEMPORARY review-only pilot. Remove this file and generated workflow before
// merging. This job has no secrets, release, deploy, or artifact promotion.
package ci

workflows: "browser-candidate": {
	name: "browser baseline candidate (review only)"
	on: pull_request: types: ["opened", "synchronize", "reopened"]
	permissions: contents: "read"
	jobs: capture: {
		if:        "github.event.pull_request.head.repo.full_name == github.repository && github.head_ref == 'pickme-landing-e2e'"
		"runs-on": "ubuntu-24.04"
		container: image: _browserImage
		defaults: run: shell: "bash"
		"timeout-minutes": 25
		steps: [
			_commonSteps.checkout & {with: ref: "${{ github.event.pull_request.head.sha }}"},
			_commonSteps.mise,
			{name: "Check and build static site", run: "mise run ci"},
			_browserFixture,
			{
				name: "Capture disabled newsletter candidate; compare without updates"
				env: PYRLYN_E2E_NEWSLETTER: "disabled"
				run: """
					set -euo pipefail
					mise exec -- pnpm exec playwright test --grep @visual --update-snapshots=all
					mise exec -- pnpm run test:e2e
					mise exec -- pnpm run test:visual
					"""
			},
			_buildProductionBrowser,
			{
				name: "Capture enabled production candidate; compare without updates"
				env: PYRLYN_E2E_NEWSLETTER: "enabled"
				run: """
					set -euo pipefail
					mise exec -- pnpm exec playwright test --grep @visual --update-snapshots=all
					mise exec -- pnpm run test:e2e
					mise exec -- pnpm run test:visual
					"""
			},
			{
				name: "Prove the gates fail closed in disposable candidate scratch"
				env: PYRLYN_E2E_NEWSLETTER: "enabled"
				run: "mise exec -- bash scripts/prove-browser-gate-candidate.sh ${{ github.event.pull_request.head.sha }}"
			},
			{
				name: "Upload candidate screenshots for explicit review only"
				if:   "always()"
				uses: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
				with: {
					name:                "browser-candidate-${{ github.event.pull_request.head.sha }}-${{ github.run_id }}-${{ github.run_attempt }}"
					path:                "tests/__screenshots__"
					"if-no-files-found": "error"
					"retention-days":    7
				}
			},
			{
				name: "Upload deliberate failure evidence (review only)"
				if:   "always()"
				uses: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
				with: {
					name:                "browser-candidate-negative-${{ github.event.pull_request.head.sha }}-${{ github.run_id }}-${{ github.run_attempt }}"
					path:                "build/browser-negative"
					"if-no-files-found": "warn"
					"retention-days":    7
				}
			},
		]
	}
}
