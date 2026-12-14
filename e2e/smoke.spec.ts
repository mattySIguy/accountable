import { expect, test } from '@playwright/test';

test('app opens on the dashboard and the API answers', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  const health = await page.request.get('/api/health');
  expect(await health.json()).toEqual({ status: 'ok' });
  expect(errors).toEqual([]);
});
