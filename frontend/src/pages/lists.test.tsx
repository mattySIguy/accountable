import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { fakeServer } from '../test/fakeServer';
import { renderApp } from '../test/renderApp';
import { sampleData } from '../test/sample';

let server: ReturnType<typeof fakeServer>;
beforeEach(() => {
  server = fakeServer(sampleData());
});

const rowFor = (name: string) => screen.getByRole('link', { name }).closest('tr')!;

test('organizations list shows each organization with its counts', async () => {
  renderApp('/organizations');
  await screen.findByRole('link', { name: 'Acme' });
  expect(within(rowFor('Acme')).getByText('Software')).toBeTruthy();
  expect(within(rowFor('Globex')).getAllByRole('cell')[3].textContent).toBe('0');
});

test('adding an organization saves it and closes the panel', async () => {
  renderApp('/organizations');
  fireEvent.click(await screen.findByRole('button', { name: 'Add organization' }));
  const panel = screen.getByRole('dialog', { name: 'Add organization' });
  fireEvent.change(within(panel).getByLabelText('Name'), { target: { value: 'Initech' } });
  fireEvent.change(within(panel).getByLabelText('Industry'), { target: { value: 'Banking' } });
  fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(server.sent('POST', '/api/organizations')[0].body).toMatchObject({
    name: 'Initech',
    industry: 'Banking',
  });
  expect(await screen.findByRole('link', { name: 'Initech' })).toBeTruthy();
});

test('an organization needs a name', async () => {
  renderApp('/organizations');
  fireEvent.click(await screen.findByRole('button', { name: 'Add organization' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Name is required')).toBeTruthy();
  expect(server.sent('POST', '/api/organizations')).toHaveLength(0);
});

test('Escape closes the side panel without saving', async () => {
  renderApp('/organizations');
  fireEvent.click(await screen.findByRole('button', { name: 'Add organization' }));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('editing an organization starts from its saved values', async () => {
  renderApp('/organizations');
  await screen.findByRole('link', { name: 'Acme' });
  fireEvent.click(within(rowFor('Acme')).getByRole('button', { name: /Edit/ }));
  const panel = screen.getByRole('dialog', { name: 'Edit organization' });
  expect((within(panel).getByLabelText('Notes') as HTMLTextAreaElement).value).toBe('Big account');
  fireEvent.change(within(panel).getByLabelText('Website'), { target: { value: 'acme.test' } });
  fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(server.sent('PUT', '/api/organizations/1')).toHaveLength(1));
});

test('an organization with contacts or deals cannot be deleted', async () => {
  renderApp('/organizations');
  await screen.findByRole('link', { name: 'Acme' });
  fireEvent.click(within(rowFor('Acme')).getByRole('button', { name: /Delete/ }));
  expect(await screen.findByText("Acme can't be deleted")).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Ana Cruz' })).toBeTruthy();
});

test('an empty organization can be deleted', async () => {
  renderApp('/organizations');
  await screen.findByRole('link', { name: 'Globex' });
  fireEvent.click(within(rowFor('Globex')).getByRole('button', { name: /Delete/ }));
  expect(await screen.findByText('This organization has no contacts or deals.')).toBeTruthy();
  const dialog = screen.getByRole('dialog', { name: 'Delete' });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(server.sent('DELETE', '/api/organizations/2')).toHaveLength(1));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('the status filter shows only contacts with that status', async () => {
  renderApp('/contacts');
  await screen.findByRole('link', { name: 'Ana Cruz' });
  fireEvent.click(screen.getByRole('button', { name: 'Qualified' }));
  expect(screen.queryByRole('link', { name: 'Ana Cruz' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Ben Ito' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'All' }));
  expect(screen.getByRole('link', { name: 'Ana Cruz' })).toBeTruthy();
});

test('adding a contact saves it with the chosen organization', async () => {
  renderApp('/contacts');
  fireEvent.click(await screen.findByRole('button', { name: 'Add contact' }));
  const panel = screen.getByRole('dialog', { name: 'Add contact' });
  await within(panel).findByRole('option', { name: 'Globex' });
  fireEvent.change(within(panel).getByLabelText('Name'), { target: { value: 'Cy Dorn' } });
  fireEvent.change(within(panel).getByLabelText('Organization'), { target: { value: '2' } });
  fireEvent.change(within(panel).getByLabelText('Status'), { target: { value: 'qualified' } });
  fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(server.sent('POST', '/api/contacts')).toHaveLength(1));
  expect(server.sent('POST', '/api/contacts')[0].body).toMatchObject({
    name: 'Cy Dorn',
    organization_id: 2,
    status: 'qualified',
  });
});

test('a field error from the server shows under that field', async () => {
  renderApp('/contacts');
  await screen.findByRole('link', { name: 'Ana Cruz' });
  fireEvent.click(within(rowFor('Ana Cruz')).getByRole('button', { name: /Edit/ }));
  server.failNext('PUT', '/api/contacts/10', 422, {
    detail: [{ loc: ['body', 'name'], msg: 'Name is too long' }],
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Name is too long')).toBeTruthy();
});

test('any other save failure says to try again', async () => {
  renderApp('/contacts');
  await screen.findByRole('link', { name: 'Ana Cruz' });
  fireEvent.click(within(rowFor('Ana Cruz')).getByRole('button', { name: /Edit/ }));
  server.failNext('PUT', '/api/contacts/10', 500);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Could not save. Try again.')).toBeTruthy();
});

test('deleting a contact says what happens to its deals and activities', async () => {
  renderApp('/contacts');
  await screen.findByRole('link', { name: 'Ana Cruz' });
  fireEvent.click(within(rowFor('Ana Cruz')).getByRole('button', { name: /Delete/ }));
  expect(
    await screen.findByText(
      '2 deals will stay with no main contact. 3 activities will be kept and marked as a deleted contact.',
    ),
  ).toBeTruthy();
});

test('deals list marks late deals and links each deal', async () => {
  renderApp('/deals');
  await screen.findByRole('link', { name: 'Late upgrade' });
  expect(within(rowFor('Late upgrade')).getByText('Late')).toBeTruthy();
  expect(within(rowFor('Acme renewal')).queryByText('Late')).toBeNull();
  expect(within(rowFor('Acme renewal')).getByText('$10,000')).toBeTruthy();
});

test('deals sort by stage in pipeline order', async () => {
  renderApp('/deals');
  await screen.findByRole('link', { name: 'Late upgrade' });
  fireEvent.click(screen.getByRole('columnheader', { name: /Stage/ }));
  const names = screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent);
  expect(names).toEqual(['Acme renewal', 'Late upgrade', 'Old win']);
});

test('editing a deal sends its new value', async () => {
  renderApp('/deals');
  await screen.findByRole('link', { name: 'Old win' });
  fireEvent.click(within(rowFor('Old win')).getByRole('button', { name: /Edit/ }));
  const panel = screen.getByRole('dialog', { name: 'Edit deal' });
  fireEvent.change(within(panel).getByLabelText('Value (USD)'), { target: { value: '1234' } });
  fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(server.sent('PUT', '/api/deals/102')).toHaveLength(1));
  expect(server.sent('PUT', '/api/deals/102')[0].body).toMatchObject({
    value_usd: 1234,
    contact_id: null,
  });
});
