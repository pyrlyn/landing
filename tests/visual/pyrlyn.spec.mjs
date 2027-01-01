// The reviewed snapshots belong to this site, not to the shared landing-kit.
// This test never updates baselines, masks content, or changes application data.
import { test, expect } from '../pyrlyn-fixture.mjs';

test('@visual Pyrlyn homepage exact rendered layout', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('#hero-title')).toContainText('software across');
  const mode = process.env.PYRLYN_E2E_NEWSLETTER ?? 'enabled';
  expect(['enabled', 'disabled']).toContain(mode);
  await expect(page.locator('[data-newsletter]')).toHaveAttribute('data-enabled', String(mode === 'enabled'));
  await expect(page.locator('[data-nl-verification]')).toBeHidden();
  // Shared fixture is responsible for exact font bytes and stable full-page
  // capture; no live analytics/CAPTCHA or newsletter request is needed here.
  const loaded = await page.evaluate(async () => (await document.fonts.load('400 16px Satoshi')).filter(font => font.status === 'loaded').length);
  expect(loaded).toBeGreaterThan(0);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`homepage-${mode}.png`, { fullPage: true, animations: 'disabled', caret: 'hide', scale: 'css' });
});
