import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { fakeServer } from '../test/fakeServer';
import { renderApp } from '../test/renderApp';
import { sampleData } from '../test/sample';

let server: ReturnType<typeof fakeServer>;
beforeEach(() => {
  server = fakeServer(sampleData());
});

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const timelineItem = (text: string) => screen.getByText(text).closest('li')!;

test('organization page shows its details, contacts and deals', async () => {
  renderApp('/organizations/1');
  await heading('Acme');
  expect(screen.getByText('Big account')).toBeTruthy();
  expect(await screen.findByRole('link', { name: 'Ben Ito' })).toBeTruthy();
  expect(await screen.findByRole('link', { name: 'Late upgrade' })).toBeTruthy();
});

test('an organization with nothing linked says so', async () => {
  renderApp('/organizations/2');
  await heading('Globex');
  expect(await screen.findByText('No contacts yet.')).toBeTruthy();
  expect(screen.getByText('No deals yet.')).toBeTruthy();
});

test('adding a contact from an organization page links it to that organization', async () => {
  renderApp('/organizations/2');
  await heading('Globex');
  fireEvent.click(screen.getByRole('button', { name: 'Add contact' }));
  const panel = screen.getByRole('dialog', { name: 'Add contact' });
  await within(panel).findByRole('option', { name: 'Globex' });
  expect((within(panel).getByLabelText('Organization') as HTMLSelectElement).value).toBe('2');
});

test('adding a deal from an organization page links it to that organization', async () => {
  renderApp('/organizations/2');
  await heading('Globex');
  fireEvent.click(screen.getByRole('button', { name: 'Add deal' }));
  const panel = screen.getByRole('dialog', { name: 'Add deal' });
  await within(panel).findByRole('option', { name: 'Globex' });
  expect((within(panel).getByLabelText('Organization') as HTMLSelectElement).value).toBe('2');
});

test('editing an organization from its page opens its form', async () => {
  renderApp('/organizations/1');
  await heading('Acme');
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  expect(screen.getByRole('dialog', { name: 'Edit organization' })).toBeTruthy();
});

test('deleting an organization from its page returns to the list', async () => {
  renderApp('/organizations/2');
  await heading('Globex');
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  const dialog = await screen.findByRole('dialog', { name: 'Delete' });
  await within(dialog).findByText('This organization has no contacts or deals.');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
  expect(await heading('Organizations')).toBeTruthy();
});

test('a missing record says it no longer exists', async () => {
  renderApp('/organizations/999');
  expect(await screen.findByText('This organization no longer exists.')).toBeTruthy();
});

test('missing contacts and deals say they no longer exist', async () => {
  const { unmount } = renderApp('/contacts/999');
  expect(await screen.findByText('This contact no longer exists.')).toBeTruthy();
  unmount();
  renderApp('/deals/999');
  expect(await screen.findByText('This deal no longer exists.')).toBeTruthy();
});

test('contact page shows details, deals and the timeline', async () => {
  renderApp('/contacts/10');
  await heading('Ana Cruz');
  expect(screen.getByText('Buyer')).toBeTruthy();
  expect(screen.getByText('Customer')).toBeTruthy();
  expect(await screen.findByRole('link', { name: 'Acme renewal' })).toBeTruthy();
  expect(await screen.findByText('Intro call')).toBeTruthy();
});

test('a contact with no deals or activities says so', async () => {
  renderApp('/contacts/11');
  await heading('Ben Ito');
  expect(await screen.findByText('No deals with this contact.')).toBeTruthy();
  expect(await screen.findByText(/Nothing logged yet/)).toBeTruthy();
});

test('editing a contact from its page opens the form with its values', async () => {
  renderApp('/contacts/10');
  await heading('Ana Cruz');
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  const panel = screen.getByRole('dialog', { name: 'Edit contact' });
  expect((within(panel).getByLabelText('Email') as HTMLInputElement).value).toBe(
    'ana@acme.example',
  );
});

test('deleting a contact from its page returns to the list', async () => {
  renderApp('/contacts/11');
  await heading('Ben Ito');
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  const dialog = await screen.findByRole('dialog', { name: 'Delete' });
  await within(dialog).findByText(/0 deals will stay/);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
  expect(await heading('Contacts')).toBeTruthy();
});

test('logging an activity on a contact links it to that contact', async () => {
  renderApp('/contacts/11');
  await heading('Ben Ito');
  fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
  const panel = screen.getByRole('dialog', { name: 'Log activity' });
  fireEvent.change(within(panel).getByLabelText('Type'), { target: { value: 'note' } });
  fireEvent.change(within(panel).getByLabelText('Description'), {
    target: { value: 'Met at the fair' },
  });
  fireEvent.change(within(panel).getByLabelText('Follow-up date (optional)'), {
    target: { value: '2030-01-02' },
  });
  fireEvent.change(within(panel).getByLabelText('When it happened'), {
    target: { value: '2026-01-02T09:00' },
  });
  fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(server.sent('POST', '/api/activities')).toHaveLength(1));
  expect(server.sent('POST', '/api/activities')[0].body).toMatchObject({
    type: 'note',
    description: 'Met at the fair',
    follow_up_date: '2030-01-02',
    occurred_at: '2026-01-02T09:00',
    contact_id: 11,
    deal_id: null,
  });
});

test('an activity needs a description', async () => {
  renderApp('/contacts/11');
  await heading('Ben Ito');
  fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Description is required')).toBeTruthy();
});

test('an open follow-up can be marked done from the timeline', async () => {
  renderApp('/contacts/10');
  await screen.findByText('Send the contract');
  fireEvent.click(
    within(timelineItem('Send the contract')).getByRole('button', { name: 'Mark done' }),
  );
  await waitFor(() => expect(server.sent('POST', '/api/activities/300/done')).toHaveLength(1));
  expect(
    within(timelineItem('Intro call')).queryByRole('button', { name: 'Mark done' }),
  ).toBeNull();
});

test('editing an activity keeps its links', async () => {
  renderApp('/contacts/10');
  await screen.findByText('Intro call');
  fireEvent.click(within(timelineItem('Intro call')).getByRole('button', { name: 'Edit' }));
  const panel = screen.getByRole('dialog', { name: 'Edit activity' });
  fireEvent.change(within(panel).getByLabelText('Description'), {
    target: { value: 'Intro call, went well' },
  });
  fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(server.sent('PUT', '/api/activities/302')).toHaveLength(1));
  expect(server.sent('PUT', '/api/activities/302')[0].body).toMatchObject({
    description: 'Intro call, went well',
    contact_id: 10,
  });
});

test('a stage change entry can only have its description and time edited', async () => {
  renderApp('/deals/100');
  await screen.findByText('Stage changed from Qualified to Proposal');
  fireEvent.click(
    within(timelineItem('Stage changed from Qualified to Proposal')).getByRole('button', {
      name: 'Edit',
    }),
  );
  const panel = screen.getByRole('dialog', { name: 'Edit activity' });
  expect(within(panel).queryByLabelText('Type')).toBeNull();
  expect(within(panel).queryByLabelText('Follow-up date (optional)')).toBeNull();
});

test('deleting an activity removes only that activity', async () => {
  renderApp('/contacts/10');
  await screen.findByText('Intro call');
  fireEvent.click(within(timelineItem('Intro call')).getByRole('button', { name: 'Delete' }));
  const dialog = await screen.findByRole('dialog', { name: 'Delete' });
  expect(await within(dialog).findByText('Only this activity will be deleted.')).toBeTruthy();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(server.sent('DELETE', '/api/activities/302')).toHaveLength(1));
});

test('deal page shows expected revenue and a late badge', async () => {
  renderApp('/deals/101');
  await heading('Late upgrade');
  expect(screen.getByText('$7,000')).toBeTruthy();
  expect(screen.getByText('Late')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Ana Cruz' })).toBeTruthy();
});

test('a deal without a main contact says None', async () => {
  renderApp('/deals/102');
  await heading('Old win');
  expect(screen.getByText('None')).toBeTruthy();
  expect(screen.queryByText('Late')).toBeNull();
});

test('logging an activity on a deal links it to that deal', async () => {
  renderApp('/deals/102');
  await heading('Old win');
  fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
  const panel = screen.getByRole('dialog', { name: 'Log activity' });
  fireEvent.change(within(panel).getByLabelText('Description'), { target: { value: 'Paid' } });
  fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(server.sent('POST', '/api/activities')).toHaveLength(1));
  expect(server.sent('POST', '/api/activities')[0].body).toMatchObject({
    deal_id: 102,
    contact_id: null,
  });
});

test('editing and deleting a deal from its page', async () => {
  renderApp('/deals/102');
  await heading('Old win');
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  expect(screen.getByRole('dialog', { name: 'Edit deal' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  const dialog = await screen.findByRole('dialog', { name: 'Delete' });
  await within(dialog).findByText(/Its 0 activities will be deleted too/);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
  expect(await heading('Deals')).toBeTruthy();
});
