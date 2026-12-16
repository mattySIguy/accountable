import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { DeleteCheck } from '../lib/types';
import Overlay from './Overlay';

export type DeleteKind = 'organization' | 'contact' | 'deal' | 'activity';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What deleting this record will do to the records linked to it. */
export function deleteMessage(kind: DeleteKind, check: DeleteCheck): string {
  const activities = plural(check.activity_count ?? 0, 'activity', 'activities');
  switch (kind) {
    case 'organization':
      return 'This organization has no contacts or deals.';
    case 'contact':
      return `${plural(check.deals?.length ?? 0, 'deal', 'deals')} will stay with no main contact. ${activities} will be kept and marked as a deleted contact.`;
    case 'deal':
      return `Its ${activities} will be deleted too, including stage changes.`;
    case 'activity':
      return 'Only this activity will be deleted.';
  }
}

function LinkedList({
  title,
  items,
  path,
  onClose,
}: {
  title: string;
  items?: { id: number; name: string }[];
  path: string;
  onClose: () => void;
}) {
  if (!items?.length) return null;
  return (
    <>
      <b>{title}</b>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <Link to={`/${path}/${item.id}`} onClick={onClose}>
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function Blocked({
  name,
  check,
  onClose,
}: {
  name: string;
  check: DeleteCheck;
  onClose: () => void;
}) {
  return (
    <>
      <h2 style={{ marginTop: 0 }}>{name} can't be deleted</h2>
      <p>It still has contacts or deals. Move them to another organization or delete them first.</p>
      <LinkedList title="Contacts" items={check.contacts} path="contacts" onClose={onClose} />
      <LinkedList title="Deals" items={check.deals} path="deals" onClose={onClose} />
      <div className="actions">
        <button className="btn ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}

export default function ConfirmDelete({
  kind,
  id,
  name,
  onConfirm,
  onClose,
}: {
  kind: DeleteKind;
  id: number;
  name: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { data } = useQuery({
    queryKey: ['delete-check', kind, id],
    queryFn: () => api.deleteCheck(kind, id),
    gcTime: 0,
  });
  return (
    <>
      <Overlay onClose={onClose} />
      <div className="dialog" role="dialog" aria-label="Delete">
        {data?.blocked ? (
          <Blocked name={name} check={data} onClose={onClose} />
        ) : (
          <>
            <h2 style={{ marginTop: 0 }}>Delete {name}?</h2>
            <p>{data ? deleteMessage(kind, data) : 'Checking linked records…'}</p>
            <div className="actions">
              <button className="btn ghost" onClick={onClose}>
                Cancel
              </button>
              <button className="btn danger" disabled={!data} onClick={onConfirm}>
                Delete
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
