import { vi } from 'vitest';
import type { Activity, Contact, Dashboard, Deal, Organization } from '../lib/types';

export interface Data {
  organizations: Organization[];
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
  dashboard: Dashboard;
}

export interface Request {
  method: string;
  path: string;
  body?: Record<string, unknown>;
}

type Reply = { status: number; body?: unknown };
type Kind = 'organizations' | 'contacts' | 'deals' | 'activities';

/**
 * A stand-in for the backend: answers the app's fetch calls from in-memory data and records
 * every request, so tests can check what the app asked for without a real server.
 */
export function fakeServer(data: Data) {
  const db = structuredClone(data);
  const requests: Request[] = [];
  const failures = new Map<string, Reply>();

  const filtered = (rows: object[], query: URLSearchParams) =>
    rows.filter((row) =>
      [...query].every(([key, value]) => String(row[key as keyof typeof row]) === value),
    );

  const find = (kind: Kind, id: number) =>
    (db[kind] as { id: number }[]).find((row) => row.id === id);

  const deleteCheck = (kind: string, id: number): Reply => {
    if (kind === 'organization') {
      const contacts = db.contacts.filter((c) => c.organization_id === id);
      const deals = db.deals.filter((d) => d.organization_id === id);
      const blocked = contacts.length + deals.length > 0;
      return { status: 200, body: { blocked, contacts, deals } };
    }
    const linked = db.activities.filter((a) =>
      kind === 'contact' ? a.contact_id === id : a.deal_id === id,
    );
    const deals = kind === 'contact' ? db.deals.filter((d) => d.contact_id === id) : [];
    return { status: 200, body: { blocked: false, deals, activity_count: linked.length } };
  };

  const save = (kind: Kind, id: number | null, body: Record<string, unknown>): Reply => {
    const rows = db[kind] as { id: number }[];
    if (id === null) {
      const row = { ...body, id: 1000 + rows.length };
      rows.push(row);
      return { status: 201, body: row };
    }
    const row = find(kind, id);
    if (!row) return { status: 404, body: { detail: 'Not found' } };
    Object.assign(row, body);
    return { status: 200, body: row };
  };

  const route = (method: string, path: string, query: URLSearchParams, body: Request['body']) => {
    const [, , kind, idText, action] = path.split('/');
    const id = idText === undefined ? null : Number(idText);
    if (kind === 'dashboard') return { status: 200, body: db.dashboard };
    if (kind === 'delete-check') return deleteCheck(idText, Number(action));
    const table = kind as Kind;
    if (method === 'DELETE') return { status: 204 };
    if (action === 'done') return save('activities', id, { follow_up_done: body?.done });
    if (action === 'move') return save('deals', id, { stage: body?.stage });
    if (method === 'GET' && id === null) return { status: 200, body: filtered(db[table], query) };
    if (method === 'GET') {
      const row = find(table, id!);
      return row ? { status: 200, body: row } : { status: 404, body: { detail: 'Not found' } };
    }
    return save(table, id, body ?? {});
  };

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      const { pathname, searchParams } = new URL(url, 'http://test');
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      requests.push({ method, path: pathname, body });
      const key = `${method} ${pathname}`;
      const reply = failures.get(key) ?? route(method, pathname, searchParams, body);
      failures.delete(key);
      return {
        ok: reply.status < 400,
        status: reply.status,
        json: async () => reply.body,
      };
    }),
  );

  return {
    requests,
    /** The requests sent with this method to this path. */
    sent: (method: string, path: string) =>
      requests.filter((r) => r.method === method && r.path === path),
    /** Make the next request with this method and path fail with this status and body. */
    failNext: (method: string, path: string, status: number, body?: unknown) => {
      failures.set(`${method} ${path}`, { status, body });
    },
  };
}
