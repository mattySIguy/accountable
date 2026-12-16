import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { api } from '../../lib/api';
import DealForm from './DealForm';

vi.mock('../../lib/api', () => ({
  ApiError: class extends Error {},
  api: {
    organizations: vi.fn(async () => [
      { id: 1, name: 'Acme' },
      { id: 2, name: 'Globex' },
    ]),
    contacts: vi.fn(async () => [
      { id: 10, name: 'Ana (Acme)', organization_id: 1 },
      { id: 20, name: 'Gus (Globex)', organization_id: 2 },
    ]),
    saveDeal: vi.fn(async () => ({})),
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DealForm onDone={vi.fn()} />
    </QueryClientProvider>,
  );
const select = (label: string) => screen.getByLabelText(label) as HTMLSelectElement;
const contactNames = () =>
  within(select('Main contact'))
    .getAllByRole('option')
    .map((o) => o.textContent);

test("contact list shows only the chosen organization's contacts and clears on organization change", async () => {
  show();
  await screen.findByRole('option', { name: 'Acme' });
  fireEvent.change(select('Organization'), { target: { value: '1' } });
  expect(contactNames()).toEqual(['No main contact', 'Ana (Acme)']);
  fireEvent.change(select('Main contact'), { target: { value: '10' } });
  expect(select('Main contact').value).toBe('10');
  fireEvent.change(select('Organization'), { target: { value: '2' } });
  expect(contactNames()).toEqual(['No main contact', 'Gus (Globex)']);
  expect(select('Main contact').value).toBe('');
});

test('save is blocked without an organization', async () => {
  show();
  await screen.findByRole('option', { name: 'Acme' });
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'New deal' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Organization is required')).toBeTruthy();
  expect(api.saveDeal).not.toHaveBeenCalled();
});

test("changing stage sets that stage's usual probability", async () => {
  show();
  await screen.findByRole('option', { name: 'Acme' });
  fireEvent.change(select('Stage'), { target: { value: 'negotiation' } });
  expect((screen.getByLabelText('Probability (%)') as HTMLInputElement).value).toBe('70');
});
