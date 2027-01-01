// Pyrlyn's actual production Satoshi face is a CDN asset, not a bundled site
// asset. Use the approved existing bytes as a local browser fixture so no
// test request depends on Fontshare, analytics, or a live CAPTCHA/service.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test as base, expect } from '@playwright/test';
import { guardExternalRequests } from '@pyrlyn/landing-kit/playwright';

import { satoshiUrl, satoshiSha256, satoshiFile } from '../scripts/prepare-browser-fixture.mjs';

export const test = base.extend({
  page: async ({ page, context, baseURL }, use) => {
    if (!baseURL) throw new Error('shared landing-kit baseURL required');
    await guardExternalRequests(context, baseURL);
    const bytes = await readFile(satoshiFile);
    if (createHash('sha256').update(bytes).digest('hex') !== satoshiSha256) throw new Error('Pyrlyn Satoshi fixture digest mismatch');
    await page.route(satoshiUrl, route => route.fulfill({
      status: 200, contentType: 'font/woff2', body: bytes,
      headers: { 'access-control-allow-origin': '*' },
    }));
    await use(page);
  },
});

export { expect };
