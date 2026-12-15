import type { Deal, Stage } from './types';
import { boardTotals, columns, expected, isLate, neighbours, totals } from './deals';

let n = 0;
const deal = (stage: Stage, value_usd: number, probability: number, close_date: string | null = '2027-01-01', position = ++n): Deal => ({
  id: ++n, name: 'D', organization_id: 1, organization_name: 'O', contact_id: null, contact_name: null,
  stage, value_usd, probability, close_date, position,
});

test('late', () => {
  expect(isLate(deal('proposal', 1, 40, '2026-12-14'), '2026-12-15')).toBe(true);
  expect(isLate(deal('proposal', 1, 40, '2026-12-15'), '2026-12-15')).toBe(false);
  expect(isLate(deal('won', 1, 100, '2026-01-01'), '2026-12-15')).toBe(false);
});

test('expected and totals use saved probability', () => {
  expect(expected(deal('proposal', 10000, 10))).toBe(1000);
  const ds = [deal('new', 10000, 5), deal('proposal', 20000, 55), deal('won', 50000, 100, '2026-12-01')];
  expect(boardTotals(ds)).toEqual({ count: 2, value: 30000, expected: 11500 });
});

test('every column totals its own cards, Won and Lost included', () => {
  const today = '2026-12-15';
  const ds = [
    deal('new', 4000, 5), deal('qualified', 7000, 20), deal('qualified', 3000, 50),
    deal('proposal', 10000, 40), deal('negotiation', 20000, 70),
    deal('won', 12500, 100, '2026-12-01'), deal('won', 9000, 100, '2026-01-01'), // second is older than 90 days
    deal('lost', 6000, 0, '2026-11-01'),
  ];
  const cols = columns(ds, today);
  expect(totals(cols.new)).toEqual({ count: 1, value: 4000, expected: 200 });
  expect(totals(cols.qualified)).toEqual({ count: 2, value: 10000, expected: 2900 });
  expect(totals(cols.proposal)).toEqual({ count: 1, value: 10000, expected: 4000 });
  expect(totals(cols.negotiation)).toEqual({ count: 1, value: 20000, expected: 14000 });
  expect(totals(cols.won)).toEqual({ count: 1, value: 12500, expected: 12500 });
  expect(totals(cols.lost)).toEqual({ count: 1, value: 6000, expected: 0 });
});

test('drop neighbours', () => {
  const col = [{ id: 1 }, { id: 2 }, { id: 3 }];
  expect(neighbours(col, 0)).toEqual({ before_id: null, after_id: 1 });
  expect(neighbours(col, 1)).toEqual({ before_id: 1, after_id: 2 });
  expect(neighbours(col, 3)).toEqual({ before_id: 3, after_id: null });
  expect(neighbours([], 0)).toEqual({ before_id: null, after_id: null });
});
