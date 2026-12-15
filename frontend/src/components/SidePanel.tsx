import type { ReactNode } from 'react';

export default function SidePanel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="side" role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </aside>
    </>
  );
}
