// Manual-only deployment of the checked portable static site artifact.
package ci

workflows: "cloudflare-static": {
	name: "cloudflare static"
	on: workflow_dispatch: inputs: {
		mode: {
			description: "Upload a preview version or promote the checked build"
			type:        "choice"
			required:    true
			default:     "preview"
			options:     ["preview", "production"]
		}
		build_only: {
			description: "Build and check the artifact without calling Cloudflare"
			type:        "boolean"
			required:    false
			default:     false
		}
	}
	permissions: contents: "read"
	concurrency: {
		group:                "cloudflare-static"
		"cancel-in-progress": false
	}
	jobs: {
		build: {
			if:        "github.ref == 'refs/heads/main'"
			"runs-on": "ubuntu-24.04"
			container: image: _browserImage
			defaults: run: shell: "bash"
			"timeout-minutes": 25
			outputs: {
				static_artifact_id: "${{ steps.static.outputs.artifact-id }}"
				proof_artifact_id:  "${{ steps.proof.outputs.artifact-id }}"
			}
			steps: [
				_commonSteps.checkout,
				_commonSteps.mise,
				{
					name: "Check and build preview static site"
					if:   "inputs.mode == 'preview'"
					run:  "mise run ci"
				},
				{
					name: "Check and build production static site"
					if:   "inputs.mode == 'production'"
					env: {
						PYRLYN_ENV:         "production"
						TURNSTILE_SITE_KEY: "${{ vars.PYRLYN_TURNSTILE_SITE_KEY }}"
					}
					run: """
						set -euo pipefail
						[[ -n "$TURNSTILE_SITE_KEY" ]] || { echo "Missing approved public PYRLYN_TURNSTILE_SITE_KEY" >&2; exit 1; }
						mise run ci
						"""
				},
				_browserFixture,
				{
					name: "Seal the exact final static artifact before browser tests"
					run:  "mise exec -- pnpm exec landing-kit manifest --dir build/site --out build/landing-proof.json --commit \"$GITHUB_SHA\""
				},
				_browserDisabled & {if: "inputs.mode == 'preview'"},
				_browserEnabled & {if: "inputs.mode == 'production'"},
				{
					name: "Verify the browser-tested artifact has not changed"
					run:  "mise exec -- pnpm exec landing-kit verify --dir build/site --manifest build/landing-proof.json --commit \"$GITHUB_SHA\""
				},
				{
					name: "Upload exact browser-tested static artifact"
					id:   "static"
					uses: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
					with: {
						name:                   "static-site-${{ github.sha }}-${{ github.run_id }}-${{ github.run_attempt }}"
						path:                   "build/site"
						"if-no-files-found":    "error"
						"include-hidden-files": true
						"retention-days":       7
					}
				},
				{
					name: "Upload the exact static artifact proof"
					id:   "proof"
					uses: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
					with: {
						name:                "landing-proof-${{ github.sha }}-${{ github.run_id }}-${{ github.run_attempt }}"
						path:                "build/landing-proof.json"
						"if-no-files-found": "error"
						"retention-days":    7
					}
				},
			]
		}
		deploy: {
			needs: "build"
			if:    "github.ref == 'refs/heads/main' && !inputs.build_only"
			permissions: actions: "read"
			// Pin the reviewed shared static deployment workflow.
			uses: "pyrlyn/ci/.github/workflows/cloudflare-static.yml@19e5b225898a3dc57e4c42eacafe5e31606c8ed7"
			with: {
				worker_name:           "${{ vars.CLOUDFLARE_WORKER_NAME }}"
				account_id:            "${{ vars.CLOUDFLARE_ACCOUNT_ID }}"
				mode:                  "${{ inputs.mode }}"
				require_landing_proof: true
				static_artifact_id:    "${{ needs.build.outputs.static_artifact_id }}"
				proof_artifact_id:     "${{ needs.build.outputs.proof_artifact_id }}"
			}
			secrets: cloudflare_api_token: "${{ secrets.CLOUDFLARE_STATIC_API_TOKEN }}"
		}
	}
}
