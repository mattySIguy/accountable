import type { Deal, Stage } from './types';

export const STAGES: { key: Stage; label: string; color: string; text: string; prob: number }[] = [
  { key: 'new', label: 'New', color: '#06D6A0', text: '#073B4C', prob: 5 },
  { key: 'qualified', label: 'Qualified', color: '#FFC145', text: '#073B4C', prob: 20 },
  { key: 'proposal', label: 'Proposal', color: '#F78C6B', text: '#073B4C', prob: 40 },
  { key: 'negotiation', label: 'Negotiation', color: '#118AB2', text: '#FFFFFF', prob: 70 },
  { key: 'won', label: 'Won', color: '#073B4C', text: '#FFFFFF', prob: 100 },
  { key: 'lost', label: 'Lost', color: '#8A9BA1', text: '#FFFFFF', prob: 0 },
];
export const STAGE = Object.fromEntries(STAGES.map((s) => [s.key, s])) as Record<
  Stage,
  (typeof STAGES)[number]
>;
export const OPEN: Stage[] = ['new', 'qualified', 'proposal', 'negotiation'];

export const isOpen = (stage: Stage) => OPEN.includes(stage);

export function isLate(d: Pick<Deal, 'stage' | 'close_date'>, today: string): boolean {
  return isOpen(d.stage) && !!d.close_date && d.close_date < today;
}

export const expected = (d: Pick<Deal, 'value_usd' | 'probability'>) =>
  (d.value_usd * d.probability) / 100;

export function totals(deals: Pick<Deal, 'value_usd' | 'probability'>[]) {
  return {
    count: deals.length,
    value: deals.reduce((s, d) => s + d.value_usd, 0),
    expected: deals.reduce((s, d) => s + expected(d), 0),
  };
}

export function boardTotals(deals: Deal[]) {
  return totals(deals.filter((d) => isOpen(d.stage)));
}

/** Won and Lost show only the last 90 days on the board. */
export function onBoard(d: Pick<Deal, 'stage' | 'close_date'>, today: string): boolean {
  if (isOpen(d.stage)) return true;
  if (!d.close_date) return false;
  const [y, m, day] = today.split('-').map(Number);
  const cut = new Date(y, m - 1, day - 90);
  const cutIso = `${cut.getFullYear()}-${String(cut.getMonth() + 1).padStart(2, '0')}-${String(cut.getDate()).padStart(2, '0')}`;
  return d.close_date >= cutIso;
}

export function columns(deals: Deal[], today: string): Record<Stage, Deal[]> {
  const out = Object.fromEntries(STAGES.map((s) => [s.key, [] as Deal[]])) as Record<Stage, Deal[]>;
  for (const d of deals) if (onBoard(d, today)) out[d.stage].push(d);
  for (const s of STAGES) out[s.key].sort((a, b) => a.position - b.position || a.id - b.id);
  return out;
}

/** The column after a card already in it is dropped on the card `overId`. */
export function dropInto<T extends Pick<Deal, 'id'>>(
  column: T[],
  id: number,
  overId: string | number,
): T[] {
  const from = column.findIndex((d) => d.id === id);
  const to = column.findIndex((d) => d.id === overId);
  if (to < 0 || to === from) return column;
  const rest = column.filter((d) => d.id !== id);
  rest.splice(to, 0, column[from]);
  return rest;
}

export const sameOrder = (a: Pick<Deal, 'id'>[], b: Pick<Deal, 'id'>[]) =>
  a.map((d) => d.id).join() === b.map((d) => d.id).join();

/** Position for a card dropped at `index` in `column` (the column without the moving card). */
export function positionAt(column: Pick<Deal, 'position'>[], index: number): number {
  const before = column[index - 1]?.position;
  const after = column[index]?.position;
  if (before === undefined) return after === undefined ? 1 : after - 1;
  return after === undefined ? before + 1 : (before + after) / 2;
}

/** The deal as it looks straight after a move, before the server answers. */
export function movedDeal(deal: Deal, stage: Stage, position: number, today: string): Deal {
  if (deal.stage === stage) return { ...deal, position };
  const closing = stage === 'won' || stage === 'lost';
  return {
    ...deal,
    stage,
    position,
    probability: STAGE[stage].prob,
    close_date: closing ? today : deal.close_date,
  };
}

/** Neighbours for a card dropped at `index` in `column` (the column without the moving card). */
export function neighbours(column: Pick<Deal, 'id'>[], index: number) {
  return {
    before_id: index > 0 ? column[index - 1].id : null,
    after_id: index < column.length ? column[index].id : null,
  };
}
