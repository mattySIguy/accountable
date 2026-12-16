import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { fakeServer } from '../test/fakeServer';
import { renderApp } from '../test/renderApp';
import { sampleData } from '../test/sample';

let server: ReturnType<typeof fakeServer>;
beforeEach(() => {
  server = fakeServer(sampleData());
});

test('the headline states revenue won this month and expected revenue', async () => {
  renderApp('/');
  const headline = await screen.findByRole('heading', { level: 1, name: /so far/ });
  expect(headline.textContent).toMatch(/\$25,000 won, with \$11,000 expected/);
});

test('the four figures show their numbers', async () => {
  renderApp('/');
  const figure = async (label: string) =>
    (await screen.findByTestId(`figure-${label}`)).textContent;
  expect(await figure('Revenue won this month')).toContain('2 deals won');
  expect(await figure('Open pipeline')).toContain('$20,000');
  expect(await figure('Follow-ups overdue')).toContain('1 deals running late');
});

test('the funnel shows expected revenue for each open stage', async () => {
  renderApp('/');
  expect((await screen.findByTestId('funnel-expected-negotiation')).textContent).toBe('$7,000');
  expect(screen.getByRole('img', { name: 'Funnel of open stages' })).toBeTruthy();
});

test('follow-ups are split into overdue and coming up, with who they are about', async () => {
  renderApp('/');
  const overdue = await screen.findByRole('region', { name: 'Overdue' });
  expect(within(overdue).getByText('Send the contract')).toBeTruthy();
  expect(within(overdue).getByRole('link', { name: 'Acme renewal' })).toBeTruthy();
  const coming = screen.getByRole('region', { name: 'Coming up' });
  expect(within(coming).getByText('Old Contact (deleted contact)')).toBeTruthy();
});

test('ticking a follow-up marks it done', async () => {
  renderApp('/');
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Mark done: Send the contract' }));
  await waitFor(() => expect(server.sent('POST', '/api/activities/300/done')).toHaveLength(1));
});

test('empty follow-up lists say there is nothing due', async () => {
  const data = sampleData();
  data.dashboard.follow_ups = { overdue: [], upcoming: [] };
  fakeServer(data);
  renderApp('/');
  expect(await screen.findByText('Nothing overdue.')).toBeTruthy();
  expect(screen.getByText('Nothing due in the next two weeks.')).toBeTruthy();
});
