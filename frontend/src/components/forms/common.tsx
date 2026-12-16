import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { ApiError } from '../../lib/api';

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label>
        {label}
        {children}
      </label>
      {error && <div className="error">{error}</div>}
    </div>
  );
}

/** Saves a form, refreshes every list, and maps server errors to fields. */
export function useSave<T>(save: () => Promise<T>, onDone: (r: T) => void) {
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useMutation({
    mutationFn: save,
    onSuccess: (r) => {
      qc.invalidateQueries();
      onDone(r);
    },
    onError: (e) => {
      if (e instanceof ApiError && Array.isArray(e.detail)) {
        const out: Record<string, string> = {};
        for (const d of e.detail as { loc: string[]; msg: string }[])
          out[d.loc[d.loc.length - 1]] = d.msg;
        setErrors(out);
      } else setErrors({ _: 'Could not save. Try again.' });
    },
  });
  return { errors, setErrors, submit: () => m.mutate(), saving: m.isPending };
}

export function required(values: Record<string, unknown>, fields: [string, string][]) {
  const out: Record<string, string> = {};
  for (const [key, label] of fields) {
    const v = values[key];
    if (v === null || v === undefined || String(v).trim() === '') out[key] = `${label} is required`;
  }
  return out;
}

export function Buttons({ onCancel, saving }: { onCancel: () => void; saving: boolean }) {
  return (
    <div className="actions">
      <button type="button" className="btn ghost" onClick={onCancel}>
        Cancel
      </button>
      <button type="submit" className="btn" disabled={saving}>
        Save
      </button>
    </div>
  );
}
