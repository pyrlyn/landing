package ci

// The sites under landings/. Each is its own Astro project with its own mise.toml, lockfile and Dockerfiles, and the
// projects share no config. This only lists them so a workflow runs one job per site; a new site is one more entry.
_landings: [string]: {}
_landings: {
	pyrlyn:  {}
	mailune: {}
}

// Names in declaration order, for a job matrix.
_landingNames: [for name, _ in _landings {name}]

_timeouts: {
	config:     10
	typecheck:  10
	test:       15
	docker:     30
	lighthouse: 25
}
