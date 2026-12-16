import { expect, test } from '@playwright/test';
import { addContact, addDeal, addOrg, unique, watchConsole } from './helpers';

function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('log a call with a follow-up, see it on the dashboard, mark it done', async ({
  page,
  request,
}) => {
  const clean = watchConsole(page);
  const org = await addOrg(request);
  const contact = await addContact(request, org.id);
  const text = unique('Intro call');

  await page.goto(`/contacts/${contact.id}`);
  await page.getByRole('button', { name: 'Log activity' }).click();
  const panel = page.getByRole('dialog', { name: 'Log activity' });
  await panel.getByLabel('Type').selectOption('call');
  await panel.getByLabel('Description').fill(text);
  await panel.getByLabel('Follow-up date (optional)').fill(inDays(3));
  await panel.getByRole('button', { name: 'Save' }).click();
  await expect(panel).toHaveCount(0);

  // Newest first: the new call is at the top of the timeline.
  await expect(
    page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').first(),
  ).toContainText(text);

  await page.goto('/');
  const comingUp = page.getByRole('region', { name: 'Coming up' });
  const box = comingUp.getByRole('checkbox', { name: `Mark done: ${text}` });
  await expect(box).toBeVisible();
  await box.check();
  await expect(page.getByText(text)).toHaveCount(1); // still in recent activity
  await expect(comingUp.getByRole('checkbox', { name: `Mark done: ${text}` })).toHaveCount(0);
  clean();
});

test('a stage change shows in the deal timeline', async ({ page, request }) => {
  const clean = watchConsole(page);
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id);
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole('button', { name: 'Edit' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit deal' });
  await panel.getByLabel('Stage').selectOption('proposal');
  await panel.getByRole('button', { name: 'Save' }).click();
  const timeline = page.getByRole('list', { name: 'Timeline' });
  await expect(timeline.getByRole('listitem').first()).toContainText('Moved from New to Proposal');
  await expect(timeline.getByText(/Moved from/)).toHaveCount(1);
  clean();
});
