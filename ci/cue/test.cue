// .github/workflows/test.yml is generated from this file with `mise run ci:gen`; never edit the YAML by hand.
//
// Order: the workflow check and the type checks, then the tests, then the Docker images. A failed job stops the rest.
// A pull request starts CI once, when it is opened or marked ready for review; drafts and later pushes start nothing.
// Comment `/ci` or `run ci` on the pull request to run it for the last commit (ci-command.cue). GitHub does not count
// such a run on the pull request, so `manual-result` copies its result to the commit.
package ci

import (
	"github.com/pyrlyn/ci/pipeline"
	shared "github.com/pyrlyn/ci/steps"
)

workflows: test: {
	name: "test"
	// Type-check, unit tests, build and output checks for each landing, on push to main and on pull requests.
	// Node and pnpm come from each landing's mise.toml; no secrets are needed, so this runs on forks.
	on: {
		push: branches:      ["main"]
		pull_request: types: pipeline.#PullRequestTypes
		workflow_dispatch: {}
	}
	permissions: contents: "read"
	concurrency: pipeline.#Concurrency & {#prefix: "test", #push: "ref"}
	jobs: {
		// The committed workflows must be what ci/cue generates.
		config: {
			name:              "config / cue"
			if:                pipeline.#NotDraft
			"runs-on":         "ubuntu-latest"
			"timeout-minutes": _timeouts.config
			permissions:       pipeline.#StopPermissions
			steps: [
				_commonSteps.checkout,
				_commonSteps.mise,
				_configStep,
				pipeline.#StopRun,
			]
		}
		typecheck: {
			strategy: {
				"fail-fast": true
				matrix: landing: _landingNames
			}
			name:              "typecheck (${{ matrix.landing }})"
			if:                pipeline.#NotDraft
			"runs-on":         "ubuntu-latest"
			"timeout-minutes": _timeouts.typecheck
			permissions:       pipeline.#StopPermissions
			defaults: run: "working-directory": "landings/${{ matrix.landing }}"
			steps: [
				_commonSteps.checkout,
				{uses: shared.#Actions.mise.ref, with: {version: _miseVersion, "working_directory": "landings/${{ matrix.landing }}"}},
				{name: "Type-check", run: "mise run typecheck"},
				pipeline.#StopRun,
			]
		}
		// One job per landing under landings/ (each is its own Astro project).
		test: {
			strategy: {
				"fail-fast": true
				matrix: landing: _landingNames
			}
			name:              "test (${{ matrix.landing }})"
			needs:             ["config", "typecheck"]
			"runs-on":         "ubuntu-latest"
			"timeout-minutes": _timeouts.test
			defaults: run: "working-directory": "landings/${{ matrix.landing }}"
			steps: [
				_commonSteps.checkout,
				{uses: shared.#Actions.mise.ref, with: {version: _miseVersion, "working_directory": "landings/${{ matrix.landing }}"}},
				{name: "Type-check, unit tests, build, output checks", run: "mise run ci"},
				{
					name: "Build and check with a stub API_URL (plans widget)"
					env: API_URL: "https://api.e2e.test"
					run: "pnpm run build && pnpm run check"
				},
			]
		}
		docker: {
			needs:       "test"
			permissions: pipeline.#StopPermissions
			uses:        "./.github/workflows/docker-build.yml"
		}
		"manual-result": pipeline.#ManualResult & {needs: ["config", "typecheck", "test", "docker"]}
	}
}
