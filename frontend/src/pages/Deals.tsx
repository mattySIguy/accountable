import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LateBadge, StageBadge } from '../components/Badges';
import DataTable from '../components/DataTable';
import DealForm from '../components/forms/DealForm';
import SidePanel from '../components/SidePanel';
import { api } from '../lib/api';
import { isLate, STAGES } from '../lib/deals';
import { day, money, percent, todayIso } from '../lib/format';
import type { Deal } from '../lib/types';
import { useDelete } from './useCrud';

const col = createColumnHelper<Deal>();
const stageOrder = Object.fromEntries(STAGES.map((s, i) => [s.key, i]));

export function dealColumns(today: string) {
  return [
    col.accessor('name', {
      header: 'Name',
      cell: (c) => <Link to={`/deals/${c.row.original.id}`}>{c.getValue()}</Link>,
    }),
    col.accessor('stage', {
      header: 'Stage',
      sortingFn: (a, b) => stageOrder[a.original.stage] - stageOrder[b.original.stage],
      cell: (c) => <StageBadge stage={c.getValue()} />,
    }),
    col.accessor('value_usd', {
      header: 'Value',
      cell: (c) => money(c.getValue()),
      meta: { num: true },
    }),
    col.accessor('probability', {
      header: 'Probability',
      cell: (c) => percent(c.getValue()),
      meta: { num: true },
    }),
    col.accessor('close_date', {
      header: 'Close date',
      meta: { num: true },
      cell: (c) =>
        isLate(c.row.original, today) ? (
          <span className="latetext">
            {day(c.getValue())} <LateBadge />
          </span>
        ) : (
          day(c.getValue())
        ),
    }),
    col.accessor('organization_name', {
      header: 'Organization',
      cell: (c) => (
        <Link to={`/organizations/${c.row.original.organization_id}`}>{c.getValue()}</Link>
      ),
    }),
    col.accessor((d) => d.contact_name ?? '', {
      id: 'contact',
      header: 'Main contact',
      cell: (c) =>
        c.row.original.contact_id ? (
          <Link to={`/contacts/${c.row.original.contact_id}`}>{c.getValue()}</Link>
        ) : (
          ''
        ),
    }),
  ];
}

export default function Deals() {
  const { data } = useQuery({ queryKey: ['deals'], queryFn: () => api.deals() });
  const [panel, setPanel] = useState<{ deal?: Deal } | null>(null);
  const del = useDelete('deal');
  return (
    <div className="wrap">
      <div className="head">
        <h1>Deals</h1>
        <button className="btn" onClick={() => setPanel({})}>
          Add deal
        </button>
      </div>
      {data && (
        <DataTable
          data={data}
          columns={dealColumns(todayIso())}
          searchLabel="Search deals"
          empty="No deals yet. Add one to get started."
          onEdit={(deal) => setPanel({ deal })}
          onDelete={(d) => del.ask(d)}
        />
      )}
      {panel && (
        <SidePanel title={panel.deal ? 'Edit deal' : 'Add deal'} onClose={() => setPanel(null)}>
          <DealForm deal={panel.deal} onDone={() => setPanel(null)} />
        </SidePanel>
      )}
      {del.dialog}
    </div>
  );
}
