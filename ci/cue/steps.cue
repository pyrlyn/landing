package ci

import shared "github.com/pyrlyn/ci/steps"

_miseVersion: "2026.12.14"

// The steps every workflow shares.
_commonSteps: {
	checkout: shared.#Checkout & {with: "persist-credentials": false}
	// Installs the tools in mise.toml: node, pnpm and cue.
	mise: shared.#MiseInstall & {with: version: _miseVersion}
}

// The CI config check: the committed workflows must be what ci/cue generates. Used by the `config` jobs.
_configStep: {name: "Generated workflows match ci/cue", run: "mise run ci:check"}
