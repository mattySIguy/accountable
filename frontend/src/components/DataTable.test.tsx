import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import DataTable from './DataTable';

afterEach(cleanup);

const rows = [{ name: 'Beta' }, { name: 'Alpha' }, { name: 'Gamma' }];
const columns = [{ accessorKey: 'name', header: 'Name' }];
const setup = () =>
  render(
    <DataTable
      data={rows}
      columns={columns}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      searchLabel="Search"
      empty="None yet"
    />,
  );
const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent);

test('search filters rows', () => {
  setup();
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'alp' } });
  expect(names()).toEqual(['Alpha']);
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'zzz' } });
  expect(screen.getByText('Nothing matches that search.')).toBeTruthy();
});

test('clicking a heading sorts, clicking again reverses', () => {
  setup();
  const head = screen.getByRole('columnheader', { name: /Name/ });
  fireEvent.click(head);
  expect(names()).toEqual(['Alpha', 'Beta', 'Gamma']);
  fireEvent.click(head);
  expect(names()).toEqual(['Gamma', 'Beta', 'Alpha']);
});
