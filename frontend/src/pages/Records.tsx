import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LateBadge, StageBadge, StatusBadge } from '../components/Badges';
import ContactForm from '../components/forms/ContactForm';
import DealForm from '../components/forms/DealForm';
import OrganizationForm from '../components/forms/OrganizationForm';
import SidePanel from '../components/SidePanel';
import Timeline from '../components/Timeline';
import { api } from '../lib/api';
import { expected, isLate } from '../lib/deals';
import { day, money, percent, todayIso } from '../lib/format';
import { useDelete } from './useCrud';

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="muted" style={{ fontSize: 12 }}>
        {label}
      </div>
      <div>{children || '—'}</div>
    </div>
  );
}

function Head({
  title,
  onEdit,
  onDelete,
}: {
  title: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="head">
      <h1>{title}</h1>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn ghost" onClick={onEdit}>
          Edit
        </button>
        <button className="btn danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}

export function OrganizationPage() {
  const id = Number(useParams().id);
  const nav = useNavigate();
  const org = useQuery({ queryKey: ['organization', id], queryFn: () => api.organization(id) });
  const contacts = useQuery({
    queryKey: ['contacts', 'org', id],
    queryFn: () => api.contacts(`?organization_id=${id}`),
  });
  const deals = useQuery({
    queryKey: ['deals', 'org', id],
    queryFn: () => api.deals(`?organization_id=${id}`),
  });
  const [edit, setEdit] = useState<'org' | 'contact' | 'deal' | null>(null);
  const del = useDelete('organization', () => nav('/organizations'));
  if (!org.data)
    return <div className="wrap">{org.isError ? 'This organization no longer exists.' : ''}</div>;
  const o = org.data;
  return (
    <div className="wrap">
      <Head title={o.name} onEdit={() => setEdit('org')} onDelete={() => del.ask(o)} />
      <div className="grid2" style={{ gridTemplateColumns: '1fr 2fr' }}>
        <div className="panel">
          <Detail label="Industry">{o.industry}</Detail>
          <Detail label="Website">{o.website}</Detail>
          <Detail label="Notes">{o.notes}</Detail>
        </div>
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="panel">
            <div className="head" style={{ marginBottom: 6 }}>
              <h2 style={{ margin: 0 }}>Contacts</h2>
              <button className="btn small" onClick={() => setEdit('contact')}>
                Add contact
              </button>
            </div>
            {contacts.data?.length === 0 && <div className="empty">No contacts yet.</div>}
            <table className="dt">
              <tbody>
                {contacts.data?.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/contacts/${c.id}`}>{c.name}</Link>
                    </td>
                    <td>{c.job_title}</td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="panel">
            <div className="head" style={{ marginBottom: 6 }}>
              <h2 style={{ margin: 0 }}>Deals</h2>
              <button className="btn small" onClick={() => setEdit('deal')}>
                Add deal
              </button>
            </div>
            {deals.data?.length === 0 && <div className="empty">No deals yet.</div>}
            <table className="dt">
              <tbody>
                {deals.data?.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <Link to={`/deals/${d.id}`}>{d.name}</Link>
                    </td>
                    <td>
                      <StageBadge stage={d.stage} />
                    </td>
                    <td className="num">{money(d.value_usd)}</td>
                    <td className="num">{day(d.close_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {edit === 'org' && (
        <SidePanel title="Edit organization" onClose={() => setEdit(null)}>
          <OrganizationForm org={o} onDone={() => setEdit(null)} />
        </SidePanel>
      )}
      {edit === 'contact' && (
        <SidePanel title="Add contact" onClose={() => setEdit(null)}>
          <ContactForm organizationId={id} onDone={() => setEdit(null)} />
        </SidePanel>
      )}
      {edit === 'deal' && (
        <SidePanel title="Add deal" onClose={() => setEdit(null)}>
          <DealForm organizationId={id} onDone={() => setEdit(null)} />
        </SidePanel>
      )}
      {del.dialog}
    </div>
  );
}

export function ContactPage() {
  const id = Number(useParams().id);
  const nav = useNavigate();
  const c = useQuery({ queryKey: ['contact', id], queryFn: () => api.contact(id) });
  const deals = useQuery({
    queryKey: ['deals', 'contact', id],
    queryFn: () => api.deals(`?contact_id=${id}`),
  });
  const [edit, setEdit] = useState(false);
  const del = useDelete('contact', () => nav('/contacts'));
  if (!c.data)
    return <div className="wrap">{c.isError ? 'This contact no longer exists.' : ''}</div>;
  const p = c.data;
  return (
    <div className="wrap">
      <Head title={p.name} onEdit={() => setEdit(true)} onDelete={() => del.ask(p)} />
      <div className="grid2" style={{ gridTemplateColumns: '1fr 2fr' }}>
        <div style={{ display: 'grid', gap: 20, alignContent: 'start' }}>
          <div className="panel">
            <Detail label="Organization">
              <Link to={`/organizations/${p.organization_id}`}>{p.organization_name}</Link>
            </Detail>
            <Detail label="Status">
              <StatusBadge status={p.status} />
            </Detail>
            <Detail label="Job title">{p.job_title}</Detail>
            <Detail label="Email">{p.email}</Detail>
            <Detail label="Phone">
              <span className="mono">{p.phone}</span>
            </Detail>
          </div>
          <div className="panel">
            <h2>Deals</h2>
            {deals.data?.length === 0 && <div className="empty">No deals with this contact.</div>}
            {deals.data?.map((d) => (
              <div key={d.id} style={{ padding: '6px 0' }}>
                <Link to={`/deals/${d.id}`}>{d.name}</Link> <StageBadge stage={d.stage} />
              </div>
            ))}
          </div>
        </div>
        <Timeline contactId={id} />
      </div>
      {edit && (
        <SidePanel title="Edit contact" onClose={() => setEdit(false)}>
          <ContactForm contact={p} onDone={() => setEdit(false)} />
        </SidePanel>
      )}
      {del.dialog}
    </div>
  );
}

export function DealPage() {
  const id = Number(useParams().id);
  const nav = useNavigate();
  const d = useQuery({ queryKey: ['deal', id], queryFn: () => api.deal(id) });
  const [edit, setEdit] = useState(false);
  const del = useDelete('deal', () => nav('/deals'));
  if (!d.data) return <div className="wrap">{d.isError ? 'This deal no longer exists.' : ''}</div>;
  const x = d.data;
  const late = isLate(x, todayIso());
  return (
    <div className="wrap">
      <Head title={x.name} onEdit={() => setEdit(true)} onDelete={() => del.ask(x)} />
      <div className="grid2" style={{ gridTemplateColumns: '1fr 2fr' }}>
        <div className="panel" style={{ alignSelf: 'start' }}>
          <Detail label="Stage">
            <StageBadge stage={x.stage} />
          </Detail>
          <Detail label="Value">
            <span className="mono">{money(x.value_usd)}</span>
          </Detail>
          <Detail label="Probability">
            <span className="mono">{percent(x.probability)}</span>
          </Detail>
          <Detail label="Expected revenue">
            <span className="mono">{money(expected(x))}</span>
          </Detail>
          <Detail label="Close date">
            <span className={`mono ${late ? 'latetext' : ''}`}>{day(x.close_date)}</span>{' '}
            {late && <LateBadge />}
          </Detail>
          <Detail label="Organization">
            <Link to={`/organizations/${x.organization_id}`}>{x.organization_name}</Link>
          </Detail>
          <Detail label="Main contact">
            {x.contact_id ? <Link to={`/contacts/${x.contact_id}`}>{x.contact_name}</Link> : 'None'}
          </Detail>
        </div>
        <Timeline dealId={id} />
      </div>
      {edit && (
        <SidePanel title="Edit deal" onClose={() => setEdit(false)}>
          <DealForm deal={x} onDone={() => setEdit(false)} />
        </SidePanel>
      )}
      {del.dialog}
    </div>
  );
}
