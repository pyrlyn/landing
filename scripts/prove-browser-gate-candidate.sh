#!/usr/bin/env bash
# TEMPORARY candidate-only negative proof. Remove before final merge.
set -euo pipefail
[[ "${PYRLYN_E2E_NEWSLETTER:-}" == enabled ]]
commit="${1:?exact commit SHA required}"
[[ "$commit" =~ ^[0-9a-f]{40}$ ]]
proof=build/browser-negative
mkdir -p "$proof"
golden_dir=tests/__screenshots__/pw-1.66.1-noble-amd64-6e4815b5/linux-x64/enabled/desktop-light
mapfile -t golden_files < <(find "$golden_dir" -type f -name homepage-enabled.png)
[[ "${#golden_files[@]}" == 1 ]]
golden="${golden_files[0]}"
original=build/site/index.html
cp "$golden" "$proof/original-golden.backup"
cp "$original" "$proof/original-index.backup"
restore() {
  cp "$proof/original-golden.backup" "$golden"
  cp "$proof/original-index.backup" "$original"
}
trap restore EXIT
pnpm exec landing-kit manifest --dir build/site --out "$proof/site-proof.json" --commit "$commit"
pnpm exec landing-kit verify --dir build/site --manifest "$proof/site-proof.json" --commit "$commit"
rm "$golden"
if pnpm exec playwright test --project desktop-light --grep @visual --update-snapshots=none >"$proof/missing.log" 2>&1; then
  echo "Missing golden unexpectedly passed" >&2; exit 1
fi
[[ ! -e "$golden" ]]
grep -Eiq 'snapshot.*(doesn.t exist|not found|missing)|no snapshot' "$proof/missing.log"
cp "$proof/original-golden.backup" "$golden"
# Genuine visible text change, outside any screenshot test's text assertion.
node --input-type=module -e 'import {readFileSync,writeFileSync} from "node:fs";const p="build/site/index.html",a=readFileSync(p,"utf8"); const b=a.replace("news from pyrlyn","news from pyrlyn altered pixels (candidate proof)");if(a===b)throw new Error("Expected heading not found");writeFileSync(p,b);'
if pnpm exec landing-kit verify --dir build/site --manifest "$proof/site-proof.json" --commit "$commit" >"$proof/wrong-artifact.log" 2>&1; then
  echo "Changed artifact unexpectedly passed" >&2; exit 1
fi
if pnpm exec playwright test --project desktop-light --grep @visual --update-snapshots=none >"$proof/pixels.log" 2>&1; then
  echo "Changed pixels unexpectedly passed" >&2; exit 1
fi
mapfile -t pixel_diffs < <(find test-results/enabled -name '*-diff.png')
[[ "${#pixel_diffs[@]}" -ge 1 ]]
cp "${pixel_diffs[@]}" "$proof/"
cp "$proof/original-index.backup" "$original"
if pnpm exec playwright test --project desktop-light --grep @visual-candidate-impossible --update-snapshots=none >"$proof/no-visual.log" 2>&1; then
  echo "Zero selected visual tests unexpectedly passed" >&2; exit 1
fi
grep -iq 'no tests found' "$proof/no-visual.log"
pnpm exec landing-kit verify --dir build/site --manifest "$proof/site-proof.json" --commit "$commit"
cmp "$golden" "$proof/original-golden.backup"
echo "Missing golden, changed pixels, zero selected visuals and altered artifact all failed closed."
