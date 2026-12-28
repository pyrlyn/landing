// .github/workflows/docker-build.yml is generated from this file with `mise run ci:gen`; never edit the YAML by hand.
package ci

_cacheScopes: {
	paas:   "landing-paas"
	static: "landing-static"
}

workflows: "docker-build": {
	name: "docker-build"
	// Build-check the site's images. test.yml calls this after the tests. Images are not pushed.
	// The Astro build needs no secret.
	on: workflow_call: {}
	permissions: {
		contents: "read"
		actions:  "write"
	}
	jobs: docker: {
		// The PaaS Dockerfile (builds the site inside the image) and the static
		// Dockerfile (packs an already built build/site).
		name:              "docker"
		"runs-on":         "ubuntu-latest"
		"timeout-minutes": _timeouts.docker
		steps: [
			_commonSteps.checkout,
			{uses: pins.setupBuildx.ref},
			{
				name: "Build the PaaS image"
				uses: pins.buildPush.ref
				with: {
					context:      "."
					file:         "Dockerfile"
					push:         false
					"cache-from": "type=gha,scope=\(_cacheScopes.paas)"
					"cache-to":   "type=gha,mode=max,scope=\(_cacheScopes.paas)"
				}
			},
			_commonSteps.mise,
			{name: "Build the static site", run: "mise run build"},
			{
				name: "Build the static image"
				uses: pins.buildPush.ref
				with: {
					context:          "build/site"
					file:             "docker/static/Dockerfile"
					"build-contexts": "conf=docker/static"
					push:             false
					"cache-from":     "type=gha,scope=\(_cacheScopes.static)"
					"cache-to":       "type=gha,mode=max,scope=\(_cacheScopes.static)"
				}
			},
		]
	}
}
