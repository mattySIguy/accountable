import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** A name no other test or sample record uses. */
export const unique = (label: string) =>
  `${label} ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

async function post(request: APIRequestContext, path: string, data: object) {
  const r = await request.post(path, { data });
  expect(r.ok(), await r.text()).toBeTruthy();
  return r.json();
}

export const addOrg = (r: APIRequestContext, name = unique('Org')) =>
  post(r, '/api/organizations', { name });
export const addContact = (
  r: APIRequestContext,
  organization_id: number,
  name = unique('Contact'),
  status = 'lead',
) => post(r, '/api/contacts', { name, organization_id, status });
export const addDeal = (r: APIRequestContext, organization_id: number, extra: object = {}) =>
  post(r, '/api/deals', {
    name: unique('Deal'),
    organization_id,
    stage: 'new',
    value_usd: 1000,
    probability: 5,
    ...extra,
  });

/** Fails the test on any browser console error. */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return () => expect(errors).toEqual([]);
}

export const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });
