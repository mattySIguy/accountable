import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable from '../components/DataTable';
import OrganizationForm from '../components/forms/OrganizationForm';
import SidePanel from '../components/SidePanel';
import { api } from '../lib/api';
import type { Organization } from '../lib/types';
import { useDelete } from './useCrud';

const col = createColumnHelper<Organization>();
const columns = [
  col.accessor('name', {
    header: 'Name',
    cell: (c) => <Link to={`/organizations/${c.row.original.id}`}>{c.getValue()}</Link>,
  }),
  col.accessor('industry', { header: 'Industry', cell: (c) => c.getValue() ?? '' }),
  col.accessor('website', { header: 'Website', cell: (c) => c.getValue() ?? '' }),
  col.accessor('contact_count', { header: 'Contacts', meta: { num: true } }),
  col.accessor('deal_count', { header: 'Deals', meta: { num: true } }),
];

export default function Organizations() {
  const { data } = useQuery({ queryKey: ['organizations'], queryFn: api.organizations });
  const [panel, setPanel] = useState<{ org?: Organization } | null>(null);
  const del = useDelete('organization');
  return (
    <div className="wrap">
      <div className="head">
        <h1>Organizations</h1>
        <button className="btn" onClick={() => setPanel({})}>
          Add organization
        </button>
      </div>
      {data && (
        <DataTable
          data={data}
          columns={columns}
          searchLabel="Search organizations"
          empty="No organizations yet. Add one to get started."
          onEdit={(org) => setPanel({ org })}
          onDelete={(o) => del.ask(o)}
        />
      )}
      {panel && (
        <SidePanel
          title={panel.org ? 'Edit organization' : 'Add organization'}
          onClose={() => setPanel(null)}
        >
          <OrganizationForm org={panel.org} onDone={() => setPanel(null)} />
        </SidePanel>
      )}
      {del.dialog}
    </div>
  );
}
