import { expect, test } from '@playwright/test';
import { addDeal, addOrg, watchConsole } from './helpers';

const dollars = (s: string | null) => Number((s ?? '').replace(/[^0-9]/g, ''));

test('winning a deal on the pipeline raises revenue won this month and the line chart', async ({
  page,
  request,
}) => {
  const clean = watchConsole(page);
  const VALUE = 7777;
  const org = await addOrg(request);
  const deal = await addDeal(request, org.id, {
    stage: 'negotiation',
    value_usd: VALUE,
    probability: 70,
  });

  await page.goto('/');
  const figure = page.getByTestId('figure-Revenue won this month');
  await expect(figure).toBeVisible();
  const before = dollars(await figure.locator('.mono').textContent());
  const monthBefore = (await (await request.get('/api/dashboard')).json()).monthly.at(-1).revenue;

  await page.goto('/pipeline');
  const card = page.getByTestId(`card-${deal.id}`);
  await card.scrollIntoViewIfNeeded();
  const a = (await card.boundingBox())!;
  const b = (await page.getByRole('region', { name: 'Won column' }).boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2, { steps: 5 });
  await page.mouse.move(b.x + b.width / 2, b.y + 60, { steps: 15 });
  await page.mouse.up();
  await expect
    .poll(async () => (await (await request.get(`/api/deals/${deal.id}`)).json()).stage)
    .toBe('won');

  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  // Other test files may win deals at the same time, so check "went up by at least".
  await expect
    .poll(async () => dollars(await figure.locator('.mono').textContent()))
    .toBeGreaterThanOrEqual(before + VALUE);
  const monthAfter = (await (await request.get('/api/dashboard')).json()).monthly.at(-1).revenue;
  expect(monthAfter).toBeGreaterThanOrEqual(monthBefore + VALUE);
  clean();
});
