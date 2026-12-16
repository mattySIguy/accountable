import { expect, test } from '@playwright/test';
import { addDeal, addOrg, row, unique, watchConsole } from './helpers';

test('add a deal through the form, then edit its stage', async ({ page, request }) => {
  const clean = watchConsole(page);
  const org = await addOrg(request);
  const name = unique('Fleet deal');
  await page.goto('/deals');
  await page.getByRole('button', { name: 'Add deal' }).click();
  const panel = page.getByRole('dialog', { name: /deal/i });
  await panel.getByLabel('Name').fill(name);
  await panel.getByRole('button', { name: 'Save' }).click();
  await expect(panel.getByText('Organization is required')).toBeVisible();
  await panel.getByLabel('Organization').selectOption({ label: org.name });
  await panel.getByLabel('Value (USD)').fill('12500');
  await panel.getByRole('button', { name: 'Save' }).click();
  await page.getByLabel('Search deals').fill(name);
  await expect(row(page, name)).toContainText('$12,500');
  await row(page, name).getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('dialog', { name: /deal/i }).getByLabel('Stage').selectOption('proposal');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(row(page, name)).toContainText('Proposal');
  clean();
});

test('a late deal shows the Late badge', async ({ page, request }) => {
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id, { close_date: '2020-01-01' });
  await page.goto('/deals');
  await page.getByLabel('Search deals').fill(deal.name);
  await expect(row(page, deal.name).getByText('Late')).toBeVisible();
});

test('deleting a deal removes it', async ({ page, request }) => {
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id);
  await page.goto('/deals');
  await page.getByLabel('Search deals').fill(deal.name);
  await row(page, deal.name).getByRole('button', { name: 'Delete' }).click();
  await page
    .getByRole('dialog', { name: 'Delete' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(row(page, deal.name)).toHaveCount(0);
  expect((await request.get(`/api/deals/${deal.id}`)).status()).toBe(404);
});
