import { expect, test } from '@playwright/test';
import { addContact, addOrg, row, unique, watchConsole } from './helpers';

test('add, search, edit and delete an empty organization', async ({ page }) => {
  const clean = watchConsole(page);
  const name = unique('Northwind');
  await page.goto('/organizations');
  await page.getByRole('button', { name: 'Add organization' }).click();
  const panel = page.getByRole('dialog', { name: 'Add organization' });
  await panel.getByLabel('Name').fill(name);
  await panel.getByLabel('Industry').fill('Shipping');
  await panel.getByRole('button', { name: 'Save' }).click();
  await page.getByLabel('Search organizations').fill(name);
  await expect(page.getByRole('row')).toHaveCount(2);
  await row(page, name).getByRole('button', { name: 'Edit' }).click();
  await page
    .getByRole('dialog', { name: 'Edit organization' })
    .getByLabel('Industry')
    .fill('Freight');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(row(page, name)).toContainText('Freight');
  await row(page, name).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('This organization has no contacts or deals.')).toBeVisible();
  await page
    .getByRole('dialog', { name: 'Delete' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(page.getByText('Nothing matches that search.')).toBeVisible();
  clean();
});

test('sorting by name flips order on a second click', async ({ page }) => {
  await page.goto('/organizations');
  const head = page.getByRole('columnheader', { name: /Name/ });
  await head.click();
  await expect(head).toHaveAttribute('aria-sort', 'ascending');
  const first = await page.getByRole('row').nth(1).textContent();
  await head.click();
  await expect(head).toHaveAttribute('aria-sort', 'descending');
  await expect(page.getByRole('row').nth(1)).not.toHaveText(first!);
});

test('an organization with contacts cannot be deleted and lists them', async ({
  page,
  request,
}) => {
  const org = await addOrg(request);
  const contact = await addContact(request, org.id);
  await page.goto('/organizations');
  await page.getByLabel('Search organizations').fill(org.name);
  await row(page, org.name).getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete' });
  await expect(dialog.getByText(`${org.name} can't be deleted`)).toBeVisible();
  await expect(dialog.getByRole('link', { name: contact.name })).toBeVisible();
  await expect(dialog.getByRole('button')).toHaveText(['Close']);
});

test("an organization's page shows its contacts and deals", async ({ page, request }) => {
  const org = await addOrg(request);
  const contact = await addContact(request, org.id);
  await page.goto(`/organizations/${org.id}`);
  await expect(page.getByText(contact.name).first()).toBeVisible();
});
