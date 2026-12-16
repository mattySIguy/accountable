import { todayIso } from '../lib/format';
import type { Activity, Deal } from '../lib/types';
import type { Data } from './fakeServer';

/** A date this many days from today, as "YYYY-MM-DD". */
export function daysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return todayIso(d);
}

const deal = (fields: Partial<Deal> & Pick<Deal, 'id' | 'name' | 'stage'>): Deal => ({
  organization_id: 1,
  organization_name: 'Acme',
  contact_id: 10,
  contact_name: 'Ana Cruz',
  value_usd: 10000,
  probability: 40,
  close_date: daysFromToday(30),
  position: fields.id,
  ...fields,
});

const activity = (fields: Partial<Activity> & Pick<Activity, 'id' | 'description'>): Activity => ({
  type: 'call',
  occurred_at: `${daysFromToday(-2)}T10:30:00`,
  contact_id: 10,
  contact_name: 'Ana Cruz',
  deal_id: null,
  deal_name: null,
  deleted_contact_name: null,
  follow_up_date: null,
  follow_up_done: false,
  ...fields,
});

export function sampleData(): Data {
  const overdue = activity({
    id: 300,
    description: 'Send the contract',
    follow_up_date: daysFromToday(-3),
    deal_id: 100,
    deal_name: 'Acme renewal',
  });
  const upcoming = activity({
    id: 301,
    type: 'email',
    description: 'Check in after the demo',
    contact_id: null,
    contact_name: null,
    deleted_contact_name: 'Old Contact',
    follow_up_date: daysFromToday(5),
  });
  return {
    organizations: [
      {
        id: 1,
        name: 'Acme',
        website: 'acme.example',
        industry: 'Software',
        notes: 'Big account',
        contact_count: 1,
        deal_count: 3,
      },
      {
        id: 2,
        name: 'Globex',
        website: null,
        industry: null,
        notes: null,
        contact_count: 0,
        deal_count: 0,
      },
    ],
    contacts: [
      {
        id: 10,
        name: 'Ana Cruz',
        email: 'ana@acme.example',
        phone: '(555) 200-1000',
        job_title: 'Buyer',
        organization_id: 1,
        organization_name: 'Acme',
        status: 'customer',
      },
      {
        id: 11,
        name: 'Ben Ito',
        email: null,
        phone: null,
        job_title: null,
        organization_id: 1,
        organization_name: 'Acme',
        status: 'qualified',
      },
    ],
    deals: [
      deal({ id: 100, name: 'Acme renewal', stage: 'proposal' }),
      deal({
        id: 101,
        name: 'Late upgrade',
        stage: 'negotiation',
        probability: 70,
        close_date: daysFromToday(-5),
      }),
      deal({
        id: 102,
        name: 'Old win',
        stage: 'won',
        probability: 100,
        close_date: daysFromToday(-200),
        contact_id: null,
        contact_name: null,
      }),
    ],
    activities: [
      overdue,
      upcoming,
      activity({ id: 302, description: 'Intro call' }),
      activity({
        id: 303,
        type: 'stage',
        description: 'Stage changed from Qualified to Proposal',
        deal_id: 100,
        deal_name: 'Acme renewal',
      }),
    ],
    dashboard: {
      today: todayIso(),
      figures: {
        revenue_won_this_month: 25000,
        won_this_month_count: 2,
        open_pipeline_value: 20000,
        open_deal_count: 2,
        expected_revenue: 11000,
        overdue_follow_ups: 1,
        late_deals: 1,
      },
      monthly: [{ month: todayIso().slice(0, 7), revenue: 25000, won: 2, lost: 1 }],
      funnel: [
        { stage: 'new', count: 0, value: 0, expected: 0 },
        { stage: 'qualified', count: 0, value: 0, expected: 0 },
        { stage: 'proposal', count: 1, value: 10000, expected: 4000 },
        { stage: 'negotiation', count: 1, value: 10000, expected: 7000 },
      ],
      recent: [overdue, upcoming],
      follow_ups: { overdue: [overdue], upcoming: [upcoming] },
    },
  };
}
