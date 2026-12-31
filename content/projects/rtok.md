---
title: rtok
tagline: Token-reduction CLI for AI coding agents — hooks, an MCP server and an API proxy in one Kotlin/Native binary.
repo: https://github.com/pyrlyn/rtok
homepage: https://rtok.dev/
install: "brew install pyrlyn/tap/rtok"
install_alternatives:
  - "mise use 'github:pyrlyn/rtok[asset_pattern=rtok-v0.21.0-macosArm64.tar.gz]@0.21.0'"
  - "mise use 'github:pyrlyn/rtok[asset_pattern=rtok-v0.21.0-linuxX64.tar.gz]@0.21.0'"
version: "0.21.0"
status: "Stable release · 0.21.0"
language: Kotlin
accent: "#5CE1FF"
accent2: "#FF6B4A"
accentLight: "#0B7FA0"
featured: true
order: 1
---

<!-- Local landing marketing copy. Sources checked 2026-12-31: RTOK v0.21.0 README.md,
docs/Status.md, docs/Overview.md, docs/Usage.md, docs/install-windows.md, GitHub release assets,
and the Homebrew tap's Formula/rtok.rb. On rtok.dev, the project maintains its own documentation. -->

## Overview

`rtok` reduces the context AI coding agents must carry. It is built with Kotlin Multiplatform
and Kotlin/Native, with host hooks, an MCP server and a local API proxy. A local TUI and web UI
provide access to usage and other stored data.

The latest stable release is [0.21.0](https://github.com/pyrlyn/rtok/releases/tag/v0.21.0).

## Features

- **Hooks for coding agents.** `rtok agents install claude` writes rtok's hooks and MCP entry
  into Claude Code, backing up the settings file first; `--dry-run` prints the diff and touches
  nothing. Cursor, Codex, OpenCode, pi, Kimi, Copilot, Aider, Windsurf, Zed, VS Code and more
  are registered the same way.
- **Run commands without paying for their output.** `rtok run -- <cmd>` keeps the exit code,
  archives the raw output and prints a compact summary with an id to expand it.
- **Lossless by design.** Archived payloads come back with `rtok expand <id>`, whole or by line
  range or regex match. Hooks fail open: on any error the agent gets its input unmodified.
- **Code graph over MCP.** `rtok graph index .` builds a symbol index that agents query as
  `symbol`, `callers`, `impact`, `outline` and `explore` instead of a grep-and-read chain.
- **Local API proxy.** `rtok proxy` captures provider-reported usage and can replace old tool
  results with stable archive pointers while preserving the cached prefix.
- **Measure before you keep a reduction.** `rtok stats` reads transcripts and proxy usage;
  `rtok doctor` prices the hooks, MCP servers and skills you already run.
- **Pluggable methods.** `measure`, `cmd`, `read`, `archive`, `proxy`, `inject`, `guard`,
  `memory`, `graph` and `toon` — each can be switched off in the one config file.
- **Observability.** `rtok otel flush` exports calls, logs and metrics as OTLP/HTTP JSON to
  Jaeger, Grafana, SigNoz or Maple. `rtok web` and `rtok tui` show the same data locally.

## Install

Homebrew (Apple Silicon macOS and Linux x86-64):

```sh
brew install pyrlyn/tap/rtok
rtok --version
```

mise (pin the matching native archive to 0.21.0):

```sh
# macOS / Apple Silicon
mise use 'github:pyrlyn/rtok[asset_pattern=rtok-v0.21.0-macosArm64.tar.gz]@0.21.0'
# Linux / x86-64
mise use 'github:pyrlyn/rtok[asset_pattern=rtok-v0.21.0-linuxX64.tar.gz]@0.21.0'
mise exec -- rtok --version
```

Windows x86-64 (PowerShell 5.1+; no administrator required). Only run this if you trust RTOK's
official installer, which selects and verifies the matching release archive:

```powershell
irm https://rtok.dev/install.ps1 | iex
rtok --version
```

See the [official Windows installation guide](https://github.com/pyrlyn/rtok/blob/v0.21.0/docs/install-windows.md)
for CMD, manual verification and uninstall instructions, or download
`rtok-v0.21.0-mingwX64.tar.gz` from
[GitHub Releases](https://github.com/pyrlyn/rtok/releases/tag/v0.21.0).

The same release provides macOS/Linux archives, a Linux x86-64 Debian package, an RPM and
`SHA256SUMS` for manual verification.

For current installer commands, uninstall instructions and development setup, see
[rtok.dev](https://rtok.dev/) and the
[project README](https://github.com/pyrlyn/rtok/blob/v0.21.0/README.md).

## Usage examples

Install the Claude Code integration, preview first, then check it:

```bash
rtok agents install claude --dry-run
rtok agents install claude
rtok doctor
```

Run a command through rtok and read the archived output back later:

```bash
rtok run -- cargo test
rtok expand 7f3a91 --lines 120-180
rtok expand 7f3a91 --grep "panicked" --context 3
```

Index a tree for the code graph and list the plugins:

```bash
rtok graph index .
rtok plugins
rtok config set plugins.toon.enabled false
```

Run the proxy and measure:

```bash
rtok proxy --mode passthrough
rtok stats --since 7d
rtok stats --save-baseline before-rtok
rtok stats --compare before-rtok
```

See where every setting came from:

```bash
rtok config show --sources
```

## Links

- Website and documentation: <https://rtok.dev/>
- Repository: <https://github.com/pyrlyn/rtok>
- Releases: <https://github.com/pyrlyn/rtok/releases>
- License: your choice of GNU GPLv3, a royalty-free license for proprietary desktop, mobile and web
  apps (with attribution), or a commercial license
