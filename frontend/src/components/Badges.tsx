import { STAGE } from '../lib/deals';
import type { Stage, Status } from '../lib/types';

const STATUS: Record<Status, [string, string]> = {
  lead: ['Lead', '#06D6A0'],
  qualified: ['Qualified', '#FFC145'],
  customer: ['Customer', '#F78C6B'],
};

export function StageBadge({ stage }: { stage: Stage }) {
  const s = STAGE[stage];
  return (
    <span className="badge" style={{ background: s.color, color: s.text }}>
      {s.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const [label, bg] = STATUS[status];
  return (
    <span className="badge" style={{ background: bg }}>
      {label}
    </span>
  );
}

export function LateBadge() {
  return <span className="badge late">Late</span>;
}
