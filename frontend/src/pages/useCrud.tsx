import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';
import ConfirmDelete, { type DeleteKind } from '../components/ConfirmDelete';

const PATH = {
  organization: 'organizations',
  contact: 'contacts',
  deal: 'deals',
  activity: 'activities',
} as const;

/** Shared delete flow for a table or record page. */
export function useDelete(kind: DeleteKind, after?: () => void) {
  const qc = useQueryClient();
  const [target, setTarget] = useState<{ id: number; name: string } | null>(null);
  const m = useMutation({
    mutationFn: (id: number) => api.remove(PATH[kind], id),
    // Drop the delete check first: refetching it would ask about a record that is gone.
    onSuccess: () => {
      setTarget(null);
      qc.removeQueries({ queryKey: ['delete-check'] });
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'delete-check' });
      after?.();
    },
  });
  const dialog = target && (
    <ConfirmDelete
      kind={kind}
      id={target.id}
      name={target.name}
      onClose={() => setTarget(null)}
      onConfirm={() => m.mutate(target.id)}
    />
  );
  return { ask: setTarget, dialog };
}
