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

test('drag a card to the next column: stage, probability and totals change, and it stays after a refresh', async ({
  page,
  request,
}) => {
  const clean = watchConsole(page);
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id, { value_usd: 4000 });
  await page.goto('/pipeline');
  await expect(page.getByTestId(`card-${deal.id}`)).toBeVisible();
  const count = page.getByTestId('count-qualified');
  const before = Number(await count.textContent());
  await drag(page, `card-${deal.id}`, 'Qualified column');
  await expect(count).toHaveText(String(before + 1));
  await expect(
    page.getByRole('region', { name: 'Qualified column' }).getByTestId(`card-${deal.id}`),
  ).toBeVisible();
  await expect
    .poll(async () => (await (await request.get(`/api/deals/${deal.id}`)).json()).stage)
    .toBe('qualified');
  const saved = await (await request.get(`/api/deals/${deal.id}`)).json();
  expect(saved.probability).toBe(20);
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Qualified column' }).getByTestId(`card-${deal.id}`),
  ).toBeVisible();
  clean();
});

test('drag to Won sets the close date to today', async ({ page, request }) => {
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id, { stage: 'negotiation', probability: 70 });
  await page.goto('/pipeline');
  await drag(page, `card-${deal.id}`, 'Won column');
  await expect
    .poll(async () => (await (await request.get(`/api/deals/${deal.id}`)).json()).stage)
    .toBe('won');
  const saved = await (await request.get(`/api/deals/${deal.id}`)).json();
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  expect(saved.close_date).toBe(today);
});

test('a move the server refuses shows a message and the board matches the server', async ({
  page,
  request,
}) => {
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id);
  await page.route('**/api/deals/*/move', (r) => r.fulfill({ status: 500, body: 'boom' }));
  await page.goto('/pipeline');
  await drag(page, `card-${deal.id}`, 'Proposal column');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'New column' }).getByTestId(`card-${deal.id}`),
  ).toBeVisible();
});

test('Add deal in a column starts the deal at that stage', async ({ page }) => {
  await page.goto('/pipeline');
  await page
    .getByRole('region', { name: 'Negotiation column' })
    .getByRole('button', { name: 'Add deal' })
    .click();
  await expect(page.getByRole('dialog', { name: /deal/i }).getByLabel('Stage')).toHaveValue(
    'negotiation',
  );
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
  await expect(
    page.getByRole('region', { name: 'Qualified column' }).getByTestId(`card-${deal.id}`),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/pipeline$/);
});

/** Drags one card onto another, landing just above or just below it. */
async function dragOnto(page: Page, from: string, to: string, where: 'above' | 'below') {
  await page.getByTestId(to).scrollIntoViewIfNeeded();
  const a = (await page.getByTestId(from).boundingBox())!;
  const b = (await page.getByTestId(to).boundingBox())!;
  // The board places a card by where the whole card sits, not where the pointer is,
  // so move the card so its top edge lands a little above or below the target's top edge.
  const grabY = a.y + a.height - 15; // the name at the top is a link, not a drag handle
  const shift = b.y - a.y + (where === 'above' ? -0.2 : 0.2) * b.height;
  await page.mouse.move(a.x + a.width / 2, grabY);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2, grabY - 10, { steps: 5 });
  await page.mouse.move(b.x + b.width / 2, grabY + shift, { steps: 20 });
  await page.mouse.up();
}

async function order(request: import('@playwright/test').APIRequestContext, ids: number[]) {
  const all: { id: number; position: number }[] = await (await request.get('/api/deals')).json();
  return all
    .filter((d) => ids.includes(d.id))
    .sort((x, y) => x.position - y.position)
    .map((d) => d.id);
}

test('drag within a column: to the top, then to the middle, and it stays after a refresh', async ({
  page,
  request,
}) => {
  const clean = watchConsole(page);
  const org = await addOrg(request);
  // New deals go to the top of their column, so this column reads c, b, a.
  const a = await addDeal(request, org.id, { stage: 'negotiation', probability: 70 });
  const b = await addDeal(request, org.id, { stage: 'negotiation', probability: 70 });
  const c = await addDeal(request, org.id, { stage: 'negotiation', probability: 70 });
  const ids = [a.id, b.id, c.id];
  expect(await order(request, ids)).toEqual([c.id, b.id, a.id]);

  await page.setViewportSize({ width: 1440, height: 1200 }); // all three cards on screen at once
  await page.goto('/pipeline');
  await dragOnto(page, `card-${a.id}`, `card-${c.id}`, 'above');
  await expect.poll(() => order(request, ids)).toEqual([a.id, c.id, b.id]);

  await dragOnto(page, `card-${b.id}`, `card-${c.id}`, 'above');
  await expect.poll(() => order(request, ids)).toEqual([a.id, b.id, c.id]);

  // No stage entry for a move within a column.
  const acts = await (await request.get(`/api/activities?deal_id=${a.id}`)).json();
  expect(acts).toEqual([]);

  await page.reload();
  const col = page.getByRole('region', { name: 'Negotiation column' });
  await expect(col.getByTestId(`card-${c.id}`)).toBeVisible();
  const shown = await col
    .locator('[data-testid^="card-"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
  const mine = shown.filter((t) => ids.map((i) => `card-${i}`).includes(t!));
  expect(mine).toEqual([`card-${a.id}`, `card-${b.id}`, `card-${c.id}`]);
  clean();
});
