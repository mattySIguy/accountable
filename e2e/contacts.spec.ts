import { expect, test } from '@playwright/test';
import { addContact, addDeal, addOrg, row, watchConsole } from './helpers';

test('filter contacts by status', async ({ page, request }) => {
  const org = await addOrg(request);
  const lead = await addContact(request, org.id, undefined, 'lead');
  const customer = await addContact(request, org.id, undefined, 'customer');
  await page.goto('/contacts');
  await page
    .getByRole('group', { name: 'Status filter' })
    .getByRole('button', { name: 'Customer' })
    .click();
  await expect(row(page, customer.name)).toBeVisible();
  await expect(row(page, lead.name)).toHaveCount(0);
});

test('deleting a contact keeps their deal with no main contact', async ({ page, request }) => {
  const clean = watchConsole(page);
  const org = await addOrg(request);
  const contact = await addContact(request, org.id);
  const deal = await addDeal(request, org.id, { contact_id: contact.id });
  await page.goto('/contacts');
  await page.getByLabel('Search contacts').fill(contact.name);
  await row(page, contact.name).getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete' });
  await expect(dialog).toContainText('1 deal will stay with no main contact');
  await dialog.getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, contact.name)).toHaveCount(0);
  const after = await (await request.get(`/api/deals/${deal.id}`)).json();
  expect(after.contact_id).toBeNull();
  clean();
});
