package ci

import "github.com/pyrlyn/ci/pipeline"

pipeline.#Project

// Actions that only this repository uses; the common ones are in github.com/pyrlyn/ci/steps.
pins: {
	buildPush:   {repo: "docker/build-push-action", sha: "c3c9e263c25d99ce0380d002d59b67737d91b0dc", tag: "v7.4.0"}
	setupBuildx: {repo: "docker/setup-buildx-action", sha: "f87e5991a6d7451dcb8d9637bfbc97413f497069", tag: "v4.4.1"}
}
