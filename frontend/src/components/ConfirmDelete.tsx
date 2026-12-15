import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export type DeleteKind = 'organization' | 'contact' | 'deal' | 'activity';

export default function ConfirmDelete({ kind, id, name, onConfirm, onClose }: {
  kind: DeleteKind; id: number; name: string; onConfirm: () => void; onClose: () => void;
}) {
  const { data } = useQuery({ queryKey: ['delete-check', kind, id], queryFn: () => api.deleteCheck(kind, id), gcTime: 0 });
  let message = '';
  if (data && !data.blocked) {
    if (kind === 'organization') message = 'This organization has no contacts or deals.';
    if (kind === 'contact') {
      const n = data.deals?.length ?? 0;
      message = `${n} deal${n === 1 ? '' : 's'} will stay with no main contact. ${data.activity_count} activit${data.activity_count === 1 ? 'y' : 'ies'} will be kept and marked as a deleted contact.`;
    }
    if (kind === 'deal') message = `Its ${data.activity_count} activit${data.activity_count === 1 ? 'y' : 'ies'} will be deleted too, including stage changes.`;
    if (kind === 'activity') message = 'Only this activity will be deleted.';
  }
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="dialog" role="dialog" aria-label="Delete">
        {data?.blocked ? (
          <>
            <h2 style={{ marginTop: 0 }}>{name} can't be deleted</h2>
            <p>It still has contacts or deals. Move them to another organization or delete them first.</p>
            {!!data.contacts?.length && (<><b>Contacts</b><ul>{data.contacts.map((c) => <li key={c.id}><Link to={`/contacts/${c.id}`} onClick={onClose}>{c.name}</Link></li>)}</ul></>)}
            {!!data.deals?.length && (<><b>Deals</b><ul>{data.deals.map((d) => <li key={d.id}><Link to={`/deals/${d.id}`} onClick={onClose}>{d.name}</Link></li>)}</ul></>)}
            <div className="actions"><button className="btn ghost" onClick={onClose}>Close</button></div>
          </>
        ) : (
          <>
            <h2 style={{ marginTop: 0 }}>Delete {name}?</h2>
            <p>{data ? message : 'Checking linked records…'}</p>
            <div className="actions">
              <button className="btn ghost" onClick={onClose}>Cancel</button>
              <button className="btn danger" disabled={!data} onClick={onConfirm}>Delete</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
