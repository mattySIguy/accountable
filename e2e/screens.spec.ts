import { expect, test } from '@playwright/test';

// Visits every main page, checks for real data and a clean console, and saves screenshots.
const PAGES: [string, string, string][] = [
  ['/', 'dashboard', 'Recent activity'],
  ['/pipeline', 'pipeline', 'Add deal'],
  ['/deals', 'deals', 'Close date'],
  ['/contacts', 'contacts', 'Job title'],
  ['/organizations', 'organizations', 'Industry'],
];

for (const [path, name, text] of PAGES) {
  test(`${name} shows data with no console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    await expect(page.getByText(text).first()).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `docs/screenshots/${name}-1440.png`, fullPage: true });
    expect(errors).toEqual([]);
  });
}
