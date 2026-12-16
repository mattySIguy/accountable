import { dateTime, day, money, moneyShort, monthLabel, percent, todayIso } from './format';

test('money', () => {
  expect(money(12500)).toBe('$12,500');
  expect(money(0)).toBe('$0');
  expect(moneyShort(1_200_000)).toBe('$1.2M');
  expect(moneyShort(85_000)).toBe('$85K');
  expect(moneyShort(0)).toBe('$0');
});

test('dates and percentages', () => {
  expect(day('2026-12-15')).toBe('Dec 15, 2026');
  expect(day(null)).toBe('—');
  expect(percent(40)).toBe('40%');
  expect(todayIso(new Date(2026, 0, 31, 23, 59))).toBe('2026-01-31');
});

test('times and month labels', () => {
  expect(dateTime('2026-12-15T09:05:00')).toBe('Dec 15, 2026, 9:05 AM');
  expect(dateTime('2026-12-15T13:30:00')).toBe('Dec 15, 2026, 1:30 PM');
  expect(dateTime('2026-12-15T00:00:00')).toBe('Dec 15, 2026, 12:00 AM');
  expect(monthLabel('2026-03')).toBe('Mar');
  expect(moneyShort(999)).toBe('$999');
});
