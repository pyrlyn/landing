// Site-specific browser acceptance. Shared landing-kit owns the browser/server,
// network isolation, viewport/theme matrix and artifact lifecycle.
import { test, expect } from '../pyrlyn-fixture.mjs';

const endpointPatterns = [
  'https://subscriptions.pyrlyn.dev/v1/subscriptions',
  /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d+\/subscribe$/,
];
const fixtureEmail = 'fixture@example.invalid';
const fixtureToken = 'pyrlyn-playwright-fixture-token';
const widgetScript = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const mockWidget = `(() => {
 const state = { renders: [], executed: [], removed: [] };
 window.__pyrlynFixtureWidget = state;
 window.turnstile = {
   ready(callback) { callback(); },
   render(container, options) {
     const id = 'fixture-' + (state.renders.length + 1);
     state.renders.push({id, options, container});
     return id;
   },
   execute(container) { state.executed.push(container); },
   remove(id) { state.removed.push(id); }
 };
})();`;

const expectedNewsletterMode = () => {
  const mode = process.env.PYRLYN_E2E_NEWSLETTER ?? 'enabled';
  if (!['enabled', 'disabled'].includes(mode)) throw new Error('PYRLYN_E2E_NEWSLETTER must be enabled or disabled');
  return mode;
};

async function openHome(page) {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('#hero-title')).toContainText('software across');
  await expect(page.locator('#news-title')).toHaveText('news from pyrlyn');
}

async function mockNewsletter(page, { status = 202 } = {}) {
  let scripts = 0;
  const requests = [];
  const respond = { status };
  await page.route(widgetScript, (route) => {
    scripts += 1;
    return route.fulfill({ status: 200, contentType: 'application/javascript', body: mockWidget });
  });
  for (const pattern of endpointPatterns) {
    await page.route(pattern, async (route) => {
      const origin = route.request().headers().origin ?? 'http://127.0.0.1';
      const headers = {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'POST,OPTIONS',
        'access-control-allow-headers': 'content-type,accept',
        'content-type': 'application/json',
      };
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      // Never forward this request to a real subscription service.
      expect(route.request().method()).toBe('POST');
      requests.push(route.request().postDataJSON());
      return route.fulfill({ status: respond.status, headers, json: respond.status === 202 ? { ok: true } : { error: 'fixture' } });
    });
  }
  return { requests, respond, scriptRequests: () => scripts };
}

async function widgetState(page) {
  return page.evaluate(() => {
    const s = window.__pyrlynFixtureWidget;
    if (!s) return { renders: 0, executed: 0, removed: 0 };
    return { renders: s.renders.length, executed: s.executed.length, removed: s.removed.length };
  });
}

async function completeWidget(page, index, token = fixtureToken) {
  await page.evaluate(({ index, token }) => window.__pyrlynFixtureWidget.renders[index].options.callback(token), { index, token });
}

async function assertWidgetPolicy(page) {
  const opts = await page.evaluate(() => {
    const o = window.__pyrlynFixtureWidget.renders.at(-1).options;
    return { action: o.action, appearance: o.appearance, execution: o.execution, responseField: o['response-field'] };
  });
  expect(opts).toEqual({ action: 'subscribe', appearance: 'interaction-only', execution: 'execute', responseField: false });
}

test('home content ordering, navigable links, and responsive viewport', async ({ page }) => {
  await openHome(page);
  const ordering = await page.evaluate(() => {
    const hero = document.querySelector('.v2-hero');
    const news = document.querySelector('#news');
    const directions = document.querySelector('#directions');
    return Boolean(hero && news && directions &&
      (hero.compareDocumentPosition(news) & Node.DOCUMENT_POSITION_FOLLOWING) &&
      (news.compareDocumentPosition(directions) & Node.DOCUMENT_POSITION_FOLLOWING));
  });
  expect(ordering).toBe(true);
  await expect(page.locator('.v2-hero a[href="#directions"]')).toBeVisible();
  const widths = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport + 1);
});

test('desktop/mobile projects menu supports keyboard dismissal and truthful links', async ({ page }) => {
  await openHome(page);
  const desktop = await page.locator('[data-projects-trigger]').isVisible();
  const trigger = page.locator(desktop ? '[data-projects-trigger]' : '[data-mobile-menu-toggle]');
  const panel = page.locator(desktop ? '[data-projects-megamenu]' : '[data-mobile-drawer]');
  await expect(panel).toBeHidden();
  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(panel.getByRole('link', { name: /^rtok$/i })).toHaveAttribute('href', 'https://rtok.dev');
  await expect(panel.getByRole('link', { name: /^viewlith$/i })).toHaveAttribute('href', 'https://github.com/pyrlyn/viewlith');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('newsletter validates before network, defers verification, rejects stale callback and receives exactly one mock receipt', async ({ page }) => {
  const mock = await mockNewsletter(page);
  await openHome(page);
  const shell = page.locator('[data-newsletter]');
  const email = shell.locator('[data-nl-email]');
  const consent = shell.locator('[data-nl-consent]');
  const submit = shell.locator('[data-nl-submit]');
  const verification = shell.locator('[data-nl-verification]');
  const success = shell.locator('[data-nl-success]');
  const enabled = expectedNewsletterMode() === 'enabled';
  await expect(shell).toHaveAttribute('data-enabled', String(enabled));
  await expect(verification).toBeHidden();
  expect(mock.scriptRequests()).toBe(0);
  if (!enabled) {
    await expect(email).toBeDisabled();
    await expect(consent).toBeDisabled();
    await expect(submit).toBeDisabled();
    expect(mock.requests).toEqual([]);
    return;
  }

  await expect(submit).toBeEnabled();
  await email.fill('not-an-email');
  await submit.click();
  await expect(shell.locator('[data-nl-email-error]')).toBeVisible();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await email.fill(fixtureEmail);
  await submit.click();
  await expect(shell.locator('[data-nl-server-error]')).toContainText('agree');
  expect(mock.scriptRequests()).toBe(0);
  expect(mock.requests).toEqual([]);

  await consent.check();
  await submit.click();
  await expect(verification).toBeVisible();
  await expect(submit).toHaveAttribute('aria-busy', 'true');
  await expect.poll(() => widgetState(page)).toEqual({ renders: 1, executed: 1, removed: 0 });
  await assertWidgetPolicy(page);
  expect(mock.scriptRequests()).toBe(1);
  expect(mock.requests).toEqual([]);

  // Editing while verification is pending invalidates the old widget. Even an
  // artificial late vendor callback must not submit.
  await email.fill('changed@example.invalid');
  await expect(submit).toBeEnabled();
  await expect(verification).toBeHidden();
  await completeWidget(page, 0);
  expect(mock.requests).toEqual([]);

  await submit.click();
  await expect.poll(() => widgetState(page)).toEqual({ renders: 2, executed: 2, removed: 1 });
  await expect(submit).toBeDisabled();
  await completeWidget(page, 1);
  await completeWidget(page, 1); // duplicate vendor callback
  await expect(success).toBeVisible();
  await expect(success).toContainText('request received');
  await expect(success).toContainText('does not confirm an email subscription');
  expect(mock.requests).toEqual([{
    email: 'changed@example.invalid', domain: 'pyrlyn.dev', consent: true,
    consent_version: 'newsletter-interest-v1', website: '', turnstileToken: fixtureToken,
  }]);
  await success.locator('[data-nl-reset]').click();
  await expect(email).toHaveValue('');
  await expect(consent).not.toBeChecked();
  await expect(email).toBeFocused();
});

test('newsletter mock server failure is truthful, and a fresh retry succeeds', async ({ page }) => {
  const mock = await mockNewsletter(page, { status: 500 });
  await openHome(page);
  const shell = page.locator('[data-newsletter]');
  const enabled = expectedNewsletterMode() === 'enabled';
  await expect(shell).toHaveAttribute('data-enabled', String(enabled));
  const submit = shell.locator('[data-nl-submit]');
  if (!enabled) {
    await expect(submit).toBeDisabled();
    expect(mock.requests).toEqual([]);
    return;
  }
  await shell.locator('[data-nl-email]').fill(fixtureEmail);
  await shell.locator('[data-nl-consent]').check();
  await submit.click();
  await expect.poll(() => widgetState(page)).toEqual({ renders: 1, executed: 1, removed: 0 });
  await completeWidget(page, 0);
  await expect(shell.locator('[data-nl-server-error]')).toContainText('could not confirm receipt');
  await expect(shell.locator('[data-nl-success]')).toBeHidden();
  await expect(submit).toBeEnabled();
  expect(mock.requests).toHaveLength(1);

  mock.respond.status = 202;
  await submit.click();
  await expect.poll(() => widgetState(page)).toEqual({ renders: 2, executed: 2, removed: 1 });
  await completeWidget(page, 1, 'pyrlyn-playwright-fixture-token-retry');
  await expect(shell.locator('[data-nl-success]')).toBeVisible();
  expect(mock.requests).toHaveLength(2);
  expect(mock.requests[1].turnstileToken).toBe('pyrlyn-playwright-fixture-token-retry');
});
