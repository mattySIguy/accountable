import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/Badges';
import DataTable from '../components/DataTable';
import ContactForm from '../components/forms/ContactForm';
import SidePanel from '../components/SidePanel';
import { api } from '../lib/api';
import type { Contact, Status } from '../lib/types';
import { useDelete } from './useCrud';

const col = createColumnHelper<Contact>();
const columns = [
  col.accessor('name', {
    header: 'Name',
    cell: (c) => <Link to={`/contacts/${c.row.original.id}`}>{c.getValue()}</Link>,
  }),
  col.accessor('organization_name', {
    header: 'Organization',
    cell: (c) => (
      <Link to={`/organizations/${c.row.original.organization_id}`}>{c.getValue()}</Link>
    ),
  }),
  col.accessor('job_title', { header: 'Job title', cell: (c) => c.getValue() ?? '' }),
  col.accessor('email', { header: 'Email', cell: (c) => c.getValue() ?? '' }),
  col.accessor('phone', { header: 'Phone', cell: (c) => c.getValue() ?? '', meta: { num: true } }),
  col.accessor('status', { header: 'Status', cell: (c) => <StatusBadge status={c.getValue()} /> }),
];
const FILTERS: [Status | '', string][] = [
  ['', 'All'],
  ['lead', 'Lead'],
  ['qualified', 'Qualified'],
  ['customer', 'Customer'],
];

export default function Contacts() {
  const { data } = useQuery({ queryKey: ['contacts'], queryFn: () => api.contacts() });
  const [status, setStatus] = useState<Status | ''>('');
  const [panel, setPanel] = useState<{ contact?: Contact } | null>(null);
  const del = useDelete('contact');
  const rows = (data ?? []).filter((c) => !status || c.status === status);
  const toolbar = (
    <div role="group" aria-label="Status filter" style={{ display: 'flex', gap: 6 }}>
      {FILTERS.map(([key, label]) => (
        <button
          key={label}
          className={`btn small ${status === key ? '' : 'ghost'}`}
          aria-pressed={status === key}
          onClick={() => setStatus(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
  return (
    <div className="wrap">
      <div className="head">
        <h1>Contacts</h1>
        <button className="btn" onClick={() => setPanel({})}>
          Add contact
        </button>
      </div>
      {data && (
        <DataTable
          data={rows}
          columns={columns}
          searchLabel="Search contacts"
          empty="No contacts yet. Add one to get started."
          toolbar={toolbar}
          onEdit={(contact) => setPanel({ contact })}
          onDelete={(c) => del.ask(c)}
        />
      )}
      {panel && (
        <SidePanel
          title={panel.contact ? 'Edit contact' : 'Add contact'}
          onClose={() => setPanel(null)}
        >
          <ContactForm contact={panel.contact} onDone={() => setPanel(null)} />
        </SidePanel>
      )}
      {del.dialog}
    </div>
  );
}
