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
			steps: [
				_commonSteps.checkout,
				_commonSteps.mise,
				{name: "Check and build static site", run: "mise run ci"},
				_browserFixture,
				{
					name: "Build and check production newsletter configuration"
					if:   "inputs.mode == 'production'"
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
				},
				_browserDisabled & {if: "inputs.mode == 'preview'"},
				_browserEnabled & {if: "inputs.mode == 'production'"},
				{
					name: "Upload checked static artifact"
					uses: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
					with: {
						name:                "static-site-${{ github.sha }}"
						path:                "build/site"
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
			uses: "pyrlyn/ci/.github/workflows/cloudflare-static.yml@5f98af1140ca6843b364d1b9660b3ec9c90c045f"
			with: {
				worker_name: "${{ vars.CLOUDFLARE_WORKER_NAME }}"
				account_id:  "${{ vars.CLOUDFLARE_ACCOUNT_ID }}"
				mode:        "${{ inputs.mode }}"
			}
			secrets: cloudflare_api_token: "${{ secrets.CLOUDFLARE_STATIC_API_TOKEN }}"
		}
	}
}
