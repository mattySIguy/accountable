import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import ConfirmDelete from './ConfirmDelete';

vi.mock('../lib/api', () => ({
  api: {
    deleteCheck: vi.fn(async (kind: string) =>
      kind === 'organization'
        ? {
            blocked: true,
            contacts: [{ id: 1, name: 'Ana Cruz' }],
            deals: [{ id: 2, name: 'Big renewal' }],
          }
        : { blocked: false, activity_count: 3 },
    ),
  },
}));

afterEach(cleanup);

const show = (kind: 'organization' | 'deal') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ConfirmDelete kind={kind} id={1} name="Acme" onConfirm={vi.fn()} onClose={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  );

test('blocked organization shows only Close and lists the linked records', async () => {
  show('organization');
  expect(await screen.findByText("Acme can't be deleted")).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Ana Cruz' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Big renewal' })).toBeTruthy();
  expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Close']);
});

test('deal delete says how many activities go with it', async () => {
  show('deal');
  expect(await screen.findByText(/Its 3 activities will be deleted too/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy();
});
