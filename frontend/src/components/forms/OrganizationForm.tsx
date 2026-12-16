import { useState } from 'react';
import { api } from '../../lib/api';
import type { Organization } from '../../lib/types';
import { Buttons, Field, required, useSave } from './common';

export default function OrganizationForm({
  org,
  onDone,
}: {
  org?: Organization;
  onDone: () => void;
}) {
  const [v, setV] = useState({
    name: org?.name ?? '',
    website: org?.website ?? '',
    industry: org?.industry ?? '',
    notes: org?.notes ?? '',
  });
  const { errors, setErrors, submit, saving } = useSave(
    () => api.saveOrganization(v, org?.id),
    onDone,
  );
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) =>
    setV({ ...v, [k]: e.target.value });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const er = required(v, [['name', 'Name']]);
        setErrors(er);
        if (!Object.keys(er).length) submit();
      }}
    >
      <Field label="Name" error={errors.name}>
        <input className="input" value={v.name} onChange={set('name')} />
      </Field>
      <Field label="Website">
        <input className="input" value={v.website} onChange={set('website')} />
      </Field>
      <Field label="Industry">
        <input className="input" value={v.industry} onChange={set('industry')} />
      </Field>
      <Field label="Notes">
        <textarea className="input" rows={4} value={v.notes} onChange={set('notes')} />
      </Field>
      {errors._ && <div className="error">{errors._}</div>}
      <Buttons onCancel={onDone} saving={saving} />
    </form>
  );
}
