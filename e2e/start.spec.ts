import { expect, test } from '@playwright/test';
import { watchConsole } from './helpers';

test('opening the app lands on the dashboard with sample data, charts and funnel', async ({
  page,
}) => {
  const clean = watchConsole(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeAttached();
  await expect(page.getByText(/so far:/)).toBeVisible();
  // Sample data is there: some open deals and recent activity.
  await expect(page.getByTestId('figure-Open pipeline')).not.toContainText('$0');
  await expect(page.getByLabel('Recent activity').getByRole('listitem').first()).toBeVisible();
  await expect(page.getByLabel('Revenue won by month').getByRole('application')).toBeVisible();
  await expect(page.getByLabel('Deals won and lost').getByRole('application')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Funnel of open stages' })).toBeVisible();
  clean();
});

test('no request leaves the computer (fonts are bundled)', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (!['127.0.0.1', 'localhost'].includes(url.hostname) && url.protocol !== 'data:')
      outside.push(r.url());
  });
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  expect(outside).toEqual([]);
});
