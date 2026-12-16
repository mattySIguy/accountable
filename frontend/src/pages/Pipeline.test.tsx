import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { fakeServer } from '../test/fakeServer';
import { renderApp } from '../test/renderApp';
import { sampleData } from '../test/sample';

beforeEach(() => {
  fakeServer(sampleData());
});

const column = (label: string) => screen.getByRole('region', { name: `${label} column` });

test('each column shows its cards and totals', async () => {
  renderApp('/pipeline');
  await screen.findByRole('button', { name: 'Acme renewal' });
  expect(screen.getByTestId('count-proposal').textContent).toBe('1');
  expect(screen.getByTestId('value-negotiation').textContent).toBe('$10,000');
  expect(screen.getByTestId('expected-negotiation').textContent).toBe('$7,000 exp.');
  expect(screen.getByTestId('board-value').textContent).toBe('$20,000');
  expect(screen.getByTestId('board-expected').textContent).toBe('$11,000');
});

test('a late deal is marked late on its card', async () => {
  renderApp('/pipeline');
  const card = await screen.findByRole('button', { name: 'Late upgrade' });
  expect(within(card).getByText('Late')).toBeTruthy();
});

test('won deals older than 90 days are left off the board and counted', async () => {
  renderApp('/pipeline');
  await screen.findByRole('button', { name: 'Acme renewal' });
  const won = column('Won');
  expect(within(won).queryByRole('button', { name: 'Old win' })).toBeNull();
  expect(within(won).getByRole('link', { name: '1 more in Deals.' })).toBeTruthy();
  expect(within(column('New')).getByText('No deals here. Drag one in or add one.')).toBeTruthy();
});

test('clicking a card opens the deal', async () => {
  renderApp('/pipeline');
  fireEvent.click(await screen.findByRole('button', { name: 'Acme renewal' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Acme renewal' })).toBeTruthy();
});

test('pressing Enter on a card opens the deal', async () => {
  renderApp('/pipeline');
  fireEvent.keyDown(await screen.findByRole('button', { name: 'Late upgrade' }), { key: 'Enter' });
  expect(await screen.findByRole('heading', { level: 1, name: 'Late upgrade' })).toBeTruthy();
});

test("adding a deal from a column starts in that column's stage", async () => {
  renderApp('/pipeline');
  await screen.findByRole('button', { name: 'Acme renewal' });
  fireEvent.click(within(column('Qualified')).getByRole('button', { name: 'Add deal' }));
  const panel = screen.getByRole('dialog', { name: 'Add deal' });
  expect((within(panel).getByLabelText('Stage') as HTMLSelectElement).value).toBe('qualified');
  expect((within(panel).getByLabelText('Probability (%)') as HTMLInputElement).value).toBe('20');
});
