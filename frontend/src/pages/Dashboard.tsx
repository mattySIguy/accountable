import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActivityIcon } from '../components/Timeline';
import { api } from '../lib/api';
import { STAGE } from '../lib/deals';
import { dateTime, day, money, moneyShort, monthLabel } from '../lib/format';
import type { Activity, Dashboard as DashboardData } from '../lib/types';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const axis = { fontSize: 11, fontFamily: 'JetBrains Mono', fill: '#7A8D93' };

function Who({ a }: { a: Activity }) {
  return (
    <>
      {a.deal_id && <Link to={`/deals/${a.deal_id}`}>{a.deal_name}</Link>}
      {a.deal_id && (a.contact_id || a.deleted_contact_name) && ' · '}
      {a.contact_id && <Link to={`/contacts/${a.contact_id}`}>{a.contact_name}</Link>}
      {!a.contact_id && a.deleted_contact_name && (
        <span>{a.deleted_contact_name} (deleted contact)</span>
      )}
    </>
  );
}

function FollowUps({
  title,
  items,
  overdue,
}: {
  title: string;
  items: Activity[];
  overdue?: boolean;
}) {
  const qc = useQueryClient();
  const done = useMutation({
    mutationFn: (id: number) => api.markDone(id),
    onSuccess: () => qc.invalidateQueries(),
  });
  return (
    <section aria-label={title} style={{ marginBottom: 14 }}>
      <h3 style={{ fontSize: 13, margin: '6px 0', color: overdue ? '#EF476F' : '#5E7076' }}>
        {title} <span className="mono">({items.length})</span>
      </h3>
      {items.length === 0 && (
        <div className="muted" style={{ fontSize: 13 }}>
          {overdue ? 'Nothing overdue.' : 'Nothing due in the next two weeks.'}
        </div>
      )}
      {items.map((a) => (
        <label
          key={a.id}
          style={{
            display: 'grid',
            gridTemplateColumns: '22px 1fr auto',
            gap: 8,
            padding: '7px 0',
            fontSize: 13,
            alignItems: 'start',
          }}
        >
          <input
            type="checkbox"
            aria-label={`Mark done: ${a.description}`}
            onChange={() => done.mutate(a.id)}
          />
          <span>
            {a.description}
            <div className="muted" style={{ fontSize: 12 }}>
              <Who a={a} />
            </div>
          </span>
          <span className={`mono ${overdue ? 'latetext' : 'muted'}`} style={{ fontSize: 11 }}>
            {day(a.follow_up_date)}
          </span>
        </label>
      ))}
    </section>
  );
}

/** Tapered funnel, as in mockup B: each stage a trapezoid, never wider than the one above. */
function Funnel({ stages }: { stages: DashboardData['funnel'] }) {
  const W = 640,
    H = 210,
    rowH = H / stages.length;
  const max = Math.max(1, ...stages.map((s) => s.value));
  const widths = stages.map((s) => 160 + ((W - 160) * s.value) / max);
  for (let i = 1; i < widths.length; i++) widths[i] = Math.min(widths[i], widths[i - 1] - 40);
  return (
    <svg
      viewBox={`0 0 ${W} ${H + 10}`}
      width="100%"
      height={H + 10}
      role="img"
      aria-label="Funnel of open stages"
    >
      {stages.map((s, i) => {
        const st = STAGE[s.stage];
        const w1 = widths[i],
          w2 = i < stages.length - 1 ? widths[i + 1] : widths[i] - 40,
          y = i * rowH + 8;
        const pts = [
          [(W - w1) / 2, y],
          [(W + w1) / 2, y],
          [(W + w2) / 2, y + rowH - 6],
          [(W - w2) / 2, y + rowH - 6],
        ]
          .map((p) => p.join(','))
          .join(' ');
        return (
          <g key={s.stage}>
            <title>{`${st.label}: ${money(s.value)} in ${s.count} deals, ${money(s.expected)} expected`}</title>
            <polygon points={pts} fill={st.color} />
            <text
              x={W / 2}
              y={y + rowH / 2 + 2}
              textAnchor="middle"
              fill={st.text}
              fontSize={14}
              fontWeight={600}
              fontFamily="Instrument Sans"
            >
              {st.label} · <tspan fontFamily="JetBrains Mono">{moneyShort(s.value)}</tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Dashboard() {
  const { data } = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  if (!data)
    return (
      <div className="wrap">
        <h1 className="serif">Dashboard</h1>
      </div>
    );
  const f = data.figures;
  const month = MONTH_NAMES[Number(data.today.slice(5, 7)) - 1];
  const series = data.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }));
  return (
    <div className="wrap">
      <div className="head" style={{ alignItems: 'flex-end' }}>
        <h1 className="serif" style={{ fontSize: 42, lineHeight: 1.1, maxWidth: 820 }}>
          {month} so far: <em style={{ color: '#047857' }}>{money(f.revenue_won_this_month)}</em>{' '}
          won, with {money(f.expected_revenue)} expected from the open pipeline.
        </h1>
        <span className="muted mono" style={{ fontSize: 13 }}>
          {day(data.today)}
        </span>
      </div>
      <h2 style={{ position: 'absolute', left: -9999 }}>Dashboard</h2>

      <div
        className="panel"
        style={{
          display: 'grid',
          gridTemplateColumns: '300px 1fr',
          padding: 0,
          overflow: 'hidden',
          marginBottom: 20,
        }}
      >
        <div
          style={{ background: '#073B4C', color: '#fff', padding: 26, display: 'grid', gap: 20 }}
        >
          {[
            [
              'Revenue won this month',
              money(f.revenue_won_this_month),
              `${f.won_this_month_count} deals won`,
              '#06D6A0',
            ],
            [
              'Open pipeline',
              money(f.open_pipeline_value),
              `${f.open_deal_count} open deals`,
              '#fff',
            ],
            ['Expected revenue', money(f.expected_revenue), 'Value × probability', '#fff'],
            [
              'Follow-ups overdue',
              String(f.overdue_follow_ups),
              `${f.late_deals} deals running late`,
              '#FF7A97',
            ],
          ].map(([l, v, s, c]) => (
            <div key={l} data-testid={`figure-${l}`}>
              <div style={{ fontSize: 13, color: '#9DB6BE' }}>{l}</div>
              <div
                className="mono"
                style={{ fontSize: 28, fontWeight: 600, color: c, marginTop: 4 }}
              >
                {v}
              </div>
              <div style={{ fontSize: 12, color: '#9DB6BE' }}>{s}</div>
            </div>
          ))}
        </div>
        <div style={{ padding: '24px 26px 14px 10px' }} aria-label="Revenue won by month">
          <h2 style={{ marginLeft: 16, marginBottom: 2 }}>Revenue won by month</h2>
          <div className="muted" style={{ fontSize: 12, marginLeft: 16, marginBottom: 10 }}>
            Last 12 months, in US dollars
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={series}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06D6A0" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#06D6A0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#EEF2F3" />
              <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={moneyShort}
                tick={axis}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip formatter={(v) => money(Number(v))} />
              <Area
                type="linear"
                dataKey="revenue"
                name="Revenue won"
                stroke="#06D6A0"
                strokeWidth={2.5}
                fill="url(#rev)"
                dot={{ r: 4, fill: '#fff', stroke: '#06D6A0', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="panel" aria-label="Sales funnel">
          <h2 style={{ marginBottom: 2 }}>Sales funnel</h2>
          <div className="muted" style={{ fontSize: 12 }}>
            Open deals by stage. Width shows value.
          </div>
          <Funnel stages={data.funnel} />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 10,
              marginTop: 12,
            }}
          >
            {data.funnel.map((s) => (
              <div key={s.stage} className="muted" style={{ fontSize: 12 }}>
                {STAGE[s.stage].label} expected
                <b
                  className="mono"
                  style={{ display: 'block', fontSize: 15, color: '#073B4C', marginTop: 2 }}
                  data-testid={`funnel-expected-${s.stage}`}
                >
                  {money(s.expected)}
                </b>
              </div>
            ))}
          </div>
        </div>
        <div className="panel" aria-label="Deals won and lost">
          <h2>Deals won and lost</h2>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={series}>
              <CartesianGrid vertical={false} stroke="#EEF2F3" />
              <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
              <YAxis
                allowDecimals={false}
                tick={axis}
                axisLine={false}
                tickLine={false}
                width={30}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="won"
                name="Won"
                fill="#06D6A0"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="lost"
                name="Lost"
                fill="#8A9BA1"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 20 }}>
        <div className="panel" aria-label="Recent activity">
          <h2>Recent activity</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {data.recent.map((a) => (
              <li
                key={a.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '40px 1fr auto',
                  gap: 10,
                  padding: '9px 0',
                  borderTop: '1px solid #F0F4F5',
                  fontSize: 13.5,
                }}
              >
                <ActivityIcon type={a.type} />
                <div>
                  {a.description}
                  <div className="muted" style={{ fontSize: 12 }}>
                    <Who a={a} />
                  </div>
                </div>
                <span className="mono muted" style={{ fontSize: 11 }}>
                  {dateTime(a.occurred_at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel" aria-label="Follow-ups">
          <h2>Follow-ups</h2>
          <FollowUps title="Overdue" items={data.follow_ups.overdue} overdue />
          <FollowUps title="Coming up" items={data.follow_ups.upcoming} />
        </div>
      </div>
    </div>
  );
}
