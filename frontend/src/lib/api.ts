import type { Activity, Contact, Dashboard, Deal, DeleteCheck, Organization, Stage } from './types';

export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: unknown,
  ) {
    super(`Request failed (${status})`);
  }
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let detail: unknown = null;
    try {
      detail = (await res.json()).detail;
    } catch {
      /* no body */
    }
    throw new ApiError(res.status, detail);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  organizations: () => call<Organization[]>('GET', '/api/organizations'),
  organization: (id: number) => call<Organization>('GET', `/api/organizations/${id}`),
  saveOrganization: (body: Partial<Organization>, id?: number) =>
    id
      ? call<Organization>('PUT', `/api/organizations/${id}`, body)
      : call<Organization>('POST', '/api/organizations', body),
  contacts: (q = '') => call<Contact[]>('GET', `/api/contacts${q}`),
  contact: (id: number) => call<Contact>('GET', `/api/contacts/${id}`),
  saveContact: (body: Partial<Contact>, id?: number) =>
    id
      ? call<Contact>('PUT', `/api/contacts/${id}`, body)
      : call<Contact>('POST', '/api/contacts', body),
  deals: (q = '') => call<Deal[]>('GET', `/api/deals${q}`),
  deal: (id: number) => call<Deal>('GET', `/api/deals/${id}`),
  saveDeal: (body: Partial<Deal>, id?: number) =>
    id ? call<Deal>('PUT', `/api/deals/${id}`, body) : call<Deal>('POST', '/api/deals', body),
  moveDeal: (id: number, stage: Stage, before_id: number | null, after_id: number | null) =>
    call<Deal>('POST', `/api/deals/${id}/move`, { stage, before_id, after_id }),
  activities: (q: string) => call<Activity[]>('GET', `/api/activities${q}`),
  saveActivity: (body: Partial<Activity>, id?: number) =>
    id
      ? call<Activity>('PUT', `/api/activities/${id}`, body)
      : call<Activity>('POST', '/api/activities', body),
  markDone: (id: number, done = true) =>
    call<Activity>('POST', `/api/activities/${id}/done`, { done }),
  remove: (kind: 'organizations' | 'contacts' | 'deals' | 'activities', id: number) =>
    call<void>('DELETE', `/api/${kind}/${id}`),
  deleteCheck: (kind: string, id: number) =>
    call<DeleteCheck>('GET', `/api/delete-check/${kind}/${id}`),
  dashboard: () => call<Dashboard>('GET', '/api/dashboard'),
};
