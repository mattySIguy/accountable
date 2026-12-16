export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export type Status = 'lead' | 'qualified' | 'customer';
export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  deal_count: number;
}
export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number;
  organization_name: string;
  status: Status;
}
export interface Deal {
  id: number;
  name: string;
  organization_id: number;
  organization_name: string;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value_usd: number;
  probability: number;
  close_date: string | null;
  position: number;
}
export interface Activity {
  id: number;
  type: 'note' | 'call' | 'email' | 'stage';
  description: string;
  occurred_at: string;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  deleted_contact_name: string | null;
  follow_up_date: string | null;
  follow_up_done: boolean;
}
export interface Dashboard {
  today: string;
  figures: {
    revenue_won_this_month: number;
    won_this_month_count: number;
    open_pipeline_value: number;
    open_deal_count: number;
    expected_revenue: number;
    overdue_follow_ups: number;
    late_deals: number;
  };
  monthly: { month: string; revenue: number; won: number; lost: number }[];
  funnel: { stage: Stage; count: number; value: number; expected: number }[];
  recent: Activity[];
  follow_ups: { overdue: Activity[]; upcoming: Activity[] };
}
export interface DeleteCheck {
  blocked: boolean;
  contacts?: { id: number; name: string }[];
  deals?: { id: number; name: string }[];
  activity_count?: number;
  stage_entry_count?: number;
}
