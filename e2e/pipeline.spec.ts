import { expect, test, type Page } from '@playwright/test';
import { addDeal, addOrg, watchConsole } from './helpers';

test.describe.configure({ mode: 'serial' });

async function drag(page: Page, from: string, toColumn: string) {
  const card = page.getByTestId(from);
  await card.scrollIntoViewIfNeeded();
  const a = (await card.boundingBox())!;
  const b = (await page.getByRole('region', { name: toColumn }).boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2, { steps: 5 });
  await page.mouse.move(b.x + b.width / 2, b.y + 60, { steps: 15 });
  await page.mouse.up();
}

test('drag a card to the next column: stage, probability and totals change, and it stays after a refresh', async ({ page, request }) => {
  const clean = watchConsole(page);
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id, { value_usd: 4000 });
  await page.goto('/pipeline');
  await expect(page.getByTestId(`card-${deal.id}`)).toBeVisible();
  const count = page.getByTestId('count-qualified');
  const before = Number(await count.textContent());
  await drag(page, `card-${deal.id}`, 'Qualified column');
  await expect(count).toHaveText(String(before + 1));
  await expect(page.getByRole('region', { name: 'Qualified column' }).getByTestId(`card-${deal.id}`)).toBeVisible();
  await expect.poll(async () => (await (await request.get(`/api/deals/${deal.id}`)).json()).stage).toBe('qualified');
  const saved = await (await request.get(`/api/deals/${deal.id}`)).json();
  expect(saved.probability).toBe(20);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Qualified column' }).getByTestId(`card-${deal.id}`)).toBeVisible();
  clean();
});

test('drag to Won sets the close date to today', async ({ page, request }) => {
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id, { stage: 'negotiation', probability: 70 });
  await page.goto('/pipeline');
  await drag(page, `card-${deal.id}`, 'Won column');
  await expect.poll(async () => (await (await request.get(`/api/deals/${deal.id}`)).json()).stage).toBe('won');
  const saved = await (await request.get(`/api/deals/${deal.id}`)).json();
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  expect(saved.close_date).toBe(today);
});

test('a move the server refuses shows a message and the board matches the server', async ({ page, request }) => {
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id);
  await page.route('**/api/deals/*/move', (r) => r.fulfill({ status: 500, body: 'boom' }));
  await page.goto('/pipeline');
  await drag(page, `card-${deal.id}`, 'Proposal column');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('region', { name: 'New column' }).getByTestId(`card-${deal.id}`)).toBeVisible();
});

test('Add deal in a column starts the deal at that stage', async ({ page }) => {
  await page.goto('/pipeline');
  await page.getByRole('region', { name: 'Negotiation column' }).getByRole('button', { name: 'Add deal' }).click();
  await expect(page.getByRole('dialog', { name: /deal/i }).getByLabel('Stage')).toHaveValue('negotiation');
});

test('clicking a card opens the deal', async ({ page, request }) => {
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id);
  await page.goto('/pipeline');
  const card = page.getByTestId(`card-${deal.id}`);
  const box = (await card.boundingBox())!;
  await page.mouse.click(box.x + box.width - 10, box.y + box.height - 10);
  await expect(page).toHaveURL(new RegExp(`/deals/${deal.id}$`));
  await expect(page.getByText(deal.name).first()).toBeVisible();
});

test('dropping a card does not open the deal', async ({ page, request }) => {
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id);
  await page.goto('/pipeline');
  await drag(page, `card-${deal.id}`, 'Qualified column');
  await expect(page.getByRole('region', { name: 'Qualified column' }).getByTestId(`card-${deal.id}`)).toBeVisible();
  await expect(page).toHaveURL(/\/pipeline$/);
});
