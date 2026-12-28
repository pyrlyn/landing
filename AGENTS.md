# AGENTS.md

If an AGENTS.md or CLAUDE.md exists higher in the tree, follow it too; on conflict, ask the creator.

## What this repo is

The static [Astro](https://astro.build) site for pyrlyn.dev, one project at the repository root. Its theme and shared
parts (page shell, components, styles, browser scripts) come from `@pyrlyn/brand`, pinned to a commit in `package.json`:
a part that another site could use is added there, not here. The Markdown under `content/` is site content that the
build publishes, and most of it is a copy of a product repository's `docs/` folder: change it in the product repository,
not here. The workflows in `.github/workflows/` are generated from the CUE package in `ci/cue/` and are never edited by hand.

| Path | Role |
| --- | --- |
| `src/` | The site: catalog, product pages, product docs |
| `content/` | Published Markdown, mostly synced from the product repositories |
| `public/` | Static files copied as they are |
| `tests/`, `scripts/` | Unit tests and the check of the built output |
| `docker/`, `Dockerfile` | nginx config and the images |
| `ci/cue/` | Source and generator of the GitHub Actions workflows |
| `docs/` | Notes about this repository (not published by the site) |

## Documentation

Docs and specs are kept in Obsidian format. The repository root is the vault (`.obsidian/`);
notes live in `docs/` and start from `docs/Home.md`.

- Every note starts with YAML frontmatter: `title` and `tags` (the repository name plus the note
  type: `moc`, `overview`, `architecture`, `module`, `guide`, `reference`, `spec`, `research` or
  `adr`).
- Link notes with wiki-links (`[[Note]]`, `[[Note#Heading]]`, `[[Note|text]]`) and embed with
  `![[file]]`. Use Markdown links only for URLs and for source files and folders.
- Every new note is linked from `docs/Home.md` or from a note it links to. No orphan notes and no
  broken wiki-links.
- `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, the changelog and the plan files stay plain GitHub
  Markdown.
- A change that alters behavior a note describes updates that note in the same pull request.

## CI workflows

`.github/workflows/*.yml` are generated from the CUE package in `ci/cue`, which takes the shared
rules from [pyrlyn/ci](https://github.com/pyrlyn/ci). Edit the CUE, never the YAML:

```bash
bash ci/cue/gen.sh         # write the workflows
bash ci/cue/gen.sh check   # fail when they differ
bash ci/cue/gen.sh update  # take the newest pyrlyn/ci, then write them
```
