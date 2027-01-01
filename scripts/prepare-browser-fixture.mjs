// Fetch only the existing production font, pin its bytes, and keep the file
// outside the deployed artifact and source repository. Never bundle this CDN
// font into the public repository as a new redistributed asset.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
export const satoshiUrl = 'https://cdn.fontshare.com/wf/NWBQYJIM7GCZ5XWD7D26ARB3VDY55ZRT/K63EV2KZIGKLE7RANQ2U42S6SVHU5RJ7/X6XYTKIVDUW7GZTZPZNN4EUM5KH54KHF.woff2';
export const satoshiSha256 = 'e739aff9b4d02c264341d6d4872edcda28e79373aeda936f659566a1cd3eb47f';
export const satoshiFile = new URL('../build/browser-fixtures/satoshi.woff2', import.meta.url);

async function prepare() {
  const response = await fetch(satoshiUrl, { redirect: 'error', signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Could not fetch the pinned existing Satoshi fixture: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length !== 42588 || bytes.subarray(0, 4).toString() !== 'wOF2' || createHash('sha256').update(bytes).digest('hex') !== satoshiSha256)
    throw new Error('The existing site font bytes changed; review before updating the visual fixture');
  await mkdir(new URL('.', satoshiFile), { recursive: true });
  await writeFile(satoshiFile, bytes);
  console.log('Pinned existing Pyrlyn Satoshi browser fixture verified.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await prepare();
