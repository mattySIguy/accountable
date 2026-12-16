import type { ReactNode } from 'react';
import Overlay from './Overlay';

export default function SidePanel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <Overlay onClose={onClose} />
      <aside className="side" role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </aside>
    </>
  );
}
