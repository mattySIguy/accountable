import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../lib/api';
import type { Contact, Status } from '../../lib/types';
import { Buttons, Field, required, useSave } from './common';

function startingValues(contact?: Contact, organizationId?: number) {
  return {
    name: contact?.name ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    job_title: contact?.job_title ?? '',
    organization_id: contact?.organization_id ?? organizationId ?? ('' as number | ''),
    status: (contact?.status ?? 'lead') as Status,
  };
}

export default function ContactForm({
  contact,
  organizationId,
  onDone,
}: {
  contact?: Contact;
  organizationId?: number;
  onDone: () => void;
}) {
  const orgs = useQuery({ queryKey: ['organizations'], queryFn: api.organizations });
  const [v, setV] = useState(() => startingValues(contact, organizationId));
  const { errors, setErrors, submit, saving } = useSave(
    () => api.saveContact({ ...v, organization_id: Number(v.organization_id) }, contact?.id),
    onDone,
  );
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) =>
    setV({ ...v, [k]: e.target.value });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const er = required(v, [
          ['name', 'Name'],
          ['organization_id', 'Organization'],
        ]);
        setErrors(er);
        if (!Object.keys(er).length) submit();
      }}
    >
      <Field label="Name" error={errors.name}>
        <input className="input" value={v.name} onChange={set('name')} />
      </Field>
      <Field label="Organization" error={errors.organization_id}>
        <select className="input" value={v.organization_id} onChange={set('organization_id')}>
          <option value="">Choose an organization</option>
          {orgs.data?.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Status">
        <select className="input" value={v.status} onChange={set('status')}>
          <option value="lead">Lead</option>
          <option value="qualified">Qualified</option>
          <option value="customer">Customer</option>
        </select>
      </Field>
      <Field label="Job title">
        <input className="input" value={v.job_title} onChange={set('job_title')} />
      </Field>
      <Field label="Email">
        <input className="input" value={v.email} onChange={set('email')} />
      </Field>
      <Field label="Phone">
        <input className="input" value={v.phone} onChange={set('phone')} />
      </Field>
      {errors._ && <div className="error">{errors._}</div>}
      <Buttons onCancel={onDone} saving={saving} />
    </form>
  );
}
