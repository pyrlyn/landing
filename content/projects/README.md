# content/projects — project marketing pages

These are the Landing's local product summaries and catalog entries. Some originated from product repositories, but no automatic synchronization is maintained. Update marketing copy here and link to the product's own documentation for current details. The Mailune teaser remains intentionally short.

## Front matter

| Field | Type | Meaning |
| --- | --- | --- |
| `title` | string | Project name as the repository spells it (`rtok`, `cox`, `ketch`) |
| `tagline` | string, at most 160 characters | One-sentence pitch |
| `repo` | URL | `https://github.com/pyrlyn/<name>` |
| `homepage` | URL | The project's own documentation site |
| `install` | string | Primary install command, one line |
| `install_alternatives` | list of strings, optional | Other install commands, in the order the README lists them |
| `version` | string, semver without `v` | Latest published release |
| `accent` | `#RRGGBB` | Suggested accent colour, the dark-theme accent of the project's own site |
| `language` | string, optional | Main language of the source code (`Kotlin`, `Rust`, `TypeScript`), emitted as the JSON-LD `programmingLanguage`; left out of the page when unset |

## Body

An HTML comment naming the source, then these H2 sections in this order:

1. `## Overview` — one or two paragraphs, including any status caveat.
2. `## Features` — bullets, each starting with a bold name.
3. `## Install` — primary command first, then alternatives, in fenced code blocks.
4. `## Usage examples` — fenced blocks of real commands, checked against the project's CLI.
5. `## Links` — repository, documentation, releases, and the license.

This `README.md` is not a project page; a content loader globbing `*.md` here must exclude it.
