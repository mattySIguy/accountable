import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';
import { dateTime, day } from '../lib/format';
import type { Activity } from '../lib/types';
import ConfirmDelete from './ConfirmDelete';
import ActivityForm from './forms/ActivityForm';
import SidePanel from './SidePanel';

const ICON: Record<Activity['type'], [string, string, string]> = {
  call: ['☎', '#DDF1F8', '#118AB2'],
  email: ['✉', '#FFF1D1', '#9A6A00'],
  note: ['✎', '#FDE6DE', '#B4472A'],
  stage: ['➜', '#D7F8EE', '#047857'],
};

export function ActivityIcon({ type }: { type: Activity['type'] }) {
  const [ch, bg, fg] = ICON[type];
  return (
    <span
      aria-label={type}
      style={{
        width: 32,
        height: 32,
        borderRadius: '50%',
        display: 'inline-grid',
        placeItems: 'center',
        background: bg,
        color: fg,
        fontWeight: 700,
      }}
    >
      {ch}
    </span>
  );
}

export default function Timeline({ contactId, dealId }: { contactId?: number; dealId?: number }) {
  const q = contactId ? `?contact_id=${contactId}` : `?deal_id=${dealId}`;
  const { data = [] } = useQuery({ queryKey: ['activities', q], queryFn: () => api.activities(q) });
  const qc = useQueryClient();
  const [panel, setPanel] = useState<{ activity?: Activity } | null>(null);
  const [del, setDel] = useState<Activity | null>(null);
  const done = useMutation({
    mutationFn: (id: number) => api.markDone(id),
    onSuccess: () => qc.invalidateQueries(),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.remove('activities', id),
    onSuccess: () => {
      qc.invalidateQueries();
      setDel(null);
    },
  });
  return (
    <div className="panel">
      <div className="head" style={{ marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>Timeline</h2>
        <button className="btn" onClick={() => setPanel({})}>
          Log activity
        </button>
      </div>
      {data.length === 0 && (
        <div className="empty">
          Nothing logged yet. Log a call, email or note to start the timeline.
        </div>
      )}
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} aria-label="Timeline">
        {data.map((a) => (
          <li
            key={a.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '40px 1fr auto',
              gap: 10,
              padding: '12px 0',
              borderTop: '1px solid #F0F4F5',
            }}
          >
            <ActivityIcon type={a.type} />
            <div>
              <div>{a.description}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                <span className="mono">{dateTime(a.occurred_at)}</span>
                {a.follow_up_date && (
                  <>
                    {' '}
                    · Follow-up <span className="mono">{day(a.follow_up_date)}</span>
                    {a.follow_up_done ? ' (done)' : ''}
                  </>
                )}
              </div>
            </div>
            <div className="rowact">
              {a.follow_up_date && !a.follow_up_done && (
                <button className="btn ghost small" onClick={() => done.mutate(a.id)}>
                  Mark done
                </button>
              )}
              <button className="btn ghost small" onClick={() => setPanel({ activity: a })}>
                Edit
              </button>
              <button className="btn ghost small" onClick={() => setDel(a)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {panel && (
        <SidePanel
          title={panel.activity ? 'Edit activity' : 'Log activity'}
          onClose={() => setPanel(null)}
        >
          <ActivityForm
            activity={panel.activity}
            contactId={contactId}
            dealId={dealId}
            onDone={() => setPanel(null)}
          />
        </SidePanel>
      )}
      {del && (
        <ConfirmDelete
          kind="activity"
          id={del.id}
          name="this activity"
          onClose={() => setDel(null)}
          onConfirm={() => remove.mutate(del.id)}
        />
      )}
    </div>
  );
}
