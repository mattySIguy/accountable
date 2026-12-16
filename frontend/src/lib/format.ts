const full = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function money(n: number): string {
  return full.format(Math.round(n));
}

export function moneyShort(n: number): string {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `$${trim(n / 1_000_000)}M`;
  if (a >= 1_000) return `$${trim(n / 1_000)}K`;
  return money(n);
}

function trim(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '');
}

export function percent(n: number): string {
  return `${Math.round(n)}%`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-15" -> "Dec 15, 2026". Date-only strings are read as plain dates, no time zone. */
export function day(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function dateTime(iso: string): string {
  const [datePart, timePart = '00:00'] = iso.split('T');
  const [h, min] = timePart.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${day(datePart)}, ${((h + 11) % 12) + 1}:${String(min).padStart(2, '0')} ${ampm}`;
}

export function monthLabel(key: string): string {
  return MONTHS[Number(key.slice(5, 7)) - 1];
}

/** Today's local date as "YYYY-MM-DD", the same rule the server uses. */
export function todayIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
