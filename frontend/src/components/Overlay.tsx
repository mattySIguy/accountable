import { useEffect } from 'react';

/** The dimmed backdrop behind a dialog. Clicking it or pressing Escape closes the dialog. */
export default function Overlay({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <div className="overlay" role="presentation" onClick={onClose} />;
}
