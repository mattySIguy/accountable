import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../lib/api';
import { STAGE, STAGES } from '../../lib/deals';
import type { Deal, Stage } from '../../lib/types';
import { Buttons, Field, required, useSave } from './common';

type DealValues = {
  name: string;
  organization_id: number | '';
  contact_id: number | '';
  stage: Stage;
  value_usd: string;
  probability: string;
  close_date: string;
};

function startingValues(deal?: Deal, stage?: Stage, organizationId?: number): DealValues {
  if (deal) {
    return {
      name: deal.name,
      organization_id: deal.organization_id,
      contact_id: deal.contact_id ?? '',
      stage: deal.stage,
      value_usd: String(deal.value_usd),
      probability: String(deal.probability),
      close_date: deal.close_date ?? '',
    };
  }
  const start = stage ?? 'new';
  return {
    name: '',
    organization_id: organizationId ?? '',
    contact_id: '',
    stage: start,
    value_usd: '',
    probability: String(STAGE[start].prob),
    close_date: '',
  };
}

function requestBody(v: DealValues) {
  return {
    name: v.name,
    organization_id: Number(v.organization_id),
    contact_id: v.contact_id === '' ? null : Number(v.contact_id),
    stage: v.stage,
    value_usd: Number(v.value_usd || 0),
    probability: Number(v.probability),
    close_date: v.close_date || null,
  };
}

export default function DealForm({
  deal,
  stage,
  organizationId,
  onDone,
}: {
  deal?: Deal;
  stage?: Stage;
  organizationId?: number;
  onDone: () => void;
}) {
  const orgs = useQuery({ queryKey: ['organizations'], queryFn: api.organizations });
  const contacts = useQuery({ queryKey: ['contacts'], queryFn: () => api.contacts() });
  const [v, setV] = useState(() => startingValues(deal, stage, organizationId));
  const orgContacts = (contacts.data ?? []).filter(
    (c) => String(c.organization_id) === String(v.organization_id),
  );
  const { errors, setErrors, submit, saving } = useSave(
    () => api.saveDeal(requestBody(v), deal?.id),
    onDone,
  );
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
        <input
          className="input"
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
        />
      </Field>
      <Field label="Organization" error={errors.organization_id}>
        <select
          className="input"
          value={v.organization_id}
          onChange={(e) => {
            const org = e.target.value === '' ? '' : Number(e.target.value);
            const keep = (contacts.data ?? []).some(
              (c) => c.id === v.contact_id && c.organization_id === org,
            );
            setV({ ...v, organization_id: org, contact_id: keep ? v.contact_id : '' });
          }}
        >
          <option value="">Choose an organization</option>
          {orgs.data?.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Main contact" error={errors.contact_id}>
        <select
          className="input"
          value={v.contact_id}
          onChange={(e) =>
            setV({ ...v, contact_id: e.target.value === '' ? '' : Number(e.target.value) })
          }
        >
          <option value="">No main contact</option>
          {orgContacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Stage">
        <select
          className="input"
          value={v.stage}
          onChange={(e) => {
            const s = e.target.value as Stage;
            setV({ ...v, stage: s, probability: String(STAGE[s].prob) });
          }}
        >
          {STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Value (USD)" error={errors.value_usd}>
        <input
          className="input"
          type="number"
          min={0}
          value={v.value_usd}
          onChange={(e) => setV({ ...v, value_usd: e.target.value })}
        />
      </Field>
      <Field label="Probability (%)" error={errors.probability}>
        <input
          className="input"
          type="number"
          min={0}
          max={100}
          value={v.probability}
          onChange={(e) => setV({ ...v, probability: e.target.value })}
        />
      </Field>
      <Field label="Close date">
        <input
          className="input"
          type="date"
          value={v.close_date}
          onChange={(e) => setV({ ...v, close_date: e.target.value })}
        />
      </Field>
      {errors._ && <div className="error">{errors._}</div>}
      <Buttons onCancel={onDone} saving={saving} />
    </form>
  );
}
