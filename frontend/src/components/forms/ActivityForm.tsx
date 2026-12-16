import { useState } from 'react';
import { api } from '../../lib/api';
import type { Activity } from '../../lib/types';
import { Buttons, Field, required, useSave } from './common';

function nowLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function ActivityForm({
  activity,
  contactId,
  dealId,
  onDone,
}: {
  activity?: Activity;
  contactId?: number;
  dealId?: number;
  onDone: () => void;
}) {
  const isStage = activity?.type === 'stage';
  const [v, setV] = useState({
    type: activity?.type ?? 'call',
    description: activity?.description ?? '',
    occurred_at: activity?.occurred_at?.slice(0, 16) ?? nowLocal(),
    follow_up_date: activity?.follow_up_date ?? '',
  });
  const body = () => ({
    ...v,
    follow_up_date: v.follow_up_date || null,
    follow_up_done: activity?.follow_up_done ?? false,
    contact_id: activity ? activity.contact_id : (contactId ?? null),
    deal_id: activity ? activity.deal_id : (dealId ?? null),
  });
  const { errors, setErrors, submit, saving } = useSave(
    () => api.saveActivity(body(), activity?.id),
    onDone,
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const er = required(v, [['description', 'Description']]);
        setErrors(er);
        if (!Object.keys(er).length) submit();
      }}
    >
      {!isStage && (
        <Field label="Type">
          <select
            className="input"
            value={v.type}
            onChange={(e) => setV({ ...v, type: e.target.value as Activity['type'] })}
          >
            <option value="call">Call</option>
            <option value="email">Email</option>
            <option value="note">Note</option>
          </select>
        </Field>
      )}
      <Field label="Description" error={errors.description}>
        <textarea
          className="input"
          rows={3}
          value={v.description}
          onChange={(e) => setV({ ...v, description: e.target.value })}
        />
      </Field>
      <Field label="When it happened">
        <input
          className="input"
          type="datetime-local"
          value={v.occurred_at}
          onChange={(e) => setV({ ...v, occurred_at: e.target.value })}
        />
      </Field>
      {!isStage && (
        <Field label="Follow-up date (optional)">
          <input
            className="input"
            type="date"
            value={v.follow_up_date}
            onChange={(e) => setV({ ...v, follow_up_date: e.target.value })}
          />
        </Field>
      )}
      {errors._ && <div className="error">{errors._}</div>}
      <Buttons onCancel={onDone} saving={saving} />
    </form>
  );
}
