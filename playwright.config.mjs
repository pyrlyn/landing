import { defineLandingConfig } from '@pyrlyn/landing-kit/playwright';

// Only the prebuilt static artifact is served. CI renders and compares in
// the same immutable official Linux / amd64 Playwright image for both modes.
const mode = process.env.PYRLYN_E2E_NEWSLETTER ?? 'enabled';
if (!['enabled', 'disabled'].includes(mode)) throw new Error('Invalid newsletter test mode');
export default defineLandingConfig({
  artifactDir: 'build/site',
  testDir: 'tests',
  testMatch: ['**/e2e/*.spec.mjs', '**/visual/*.spec.mjs'],
  port: 4321,
  rendererId: 'pw-1.66.1-noble-amd64-6e4815b5',
  snapshotNamespace: mode,
  functionalWidths: [320],
});
