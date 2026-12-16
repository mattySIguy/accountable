import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LateBadge } from '../components/Badges';
import DealForm from '../components/forms/DealForm';
import SidePanel from '../components/SidePanel';
import { api } from '../lib/api';
import {
  boardTotals,
  columns as toColumns,
  dropInto,
  isLate,
  movedDeal,
  neighbours,
  positionAt,
  sameOrder,
  STAGE,
  STAGES,
  totals,
} from '../lib/deals';
import { day, money, moneyShort, percent, todayIso } from '../lib/format';
import type { Deal, Stage } from '../lib/types';

// A drag in progress, and when the last one ended, so the click that ends a drag doesn't also open the deal.
let dragging = false;
let moving = false;
let lastDrop = 0;

function Card({ deal, today }: { deal: Deal; today: string }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { stage: deal.stage },
  });
  const late = isLate(deal, today);
  const open = () => navigate(`/deals/${deal.id}`);
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      data-testid={`card-${deal.id}`}
      aria-label={deal.name}
      onClick={() => {
        if (!dragging && Date.now() - lastDrop > 250) open();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target === e.currentTarget) open();
      }}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        background: late ? '#FFF0F3' : '#fff',
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        cursor: 'pointer',
        boxShadow: '0 1px 2px rgba(7,59,76,.06), 0 4px 12px rgba(7,59,76,.05)',
      }}
    >
      <Link
        to={`/deals/${deal.id}`}
        style={{ fontWeight: 600, textDecoration: 'none', fontSize: 14 }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {deal.name}
      </Link>
      <div className="muted" style={{ fontSize: 12, margin: '2px 0 8px' }}>
        {deal.organization_name}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
        <span className="mono" style={{ fontWeight: 600 }}>
          {money(deal.value_usd)}
        </span>
        <span className={`mono ${late ? 'latetext' : 'muted'}`}>{day(deal.close_date)}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
        <div style={{ flex: 1, height: 5, background: '#F0F4F5', borderRadius: 3 }}>
          <div
            style={{
              width: `${deal.probability}%`,
              height: 5,
              borderRadius: 3,
              background: STAGE[deal.stage].color,
            }}
          />
        </div>
        <span className="mono muted" style={{ fontSize: 11 }}>
          {percent(deal.probability)}
        </span>
        {late && <LateBadge />}
      </div>
    </div>
  );
}

function Column({
  stage,
  deals,
  today,
  hidden,
  onAdd,
}: {
  stage: Stage;
  deals: Deal[];
  today: string;
  hidden: number;
  onAdd: () => void;
}) {
  const s = STAGE[stage];
  const { setNodeRef } = useDroppable({ id: `col-${stage}`, data: { stage } });
  const t = totals(deals);
  return (
    <section
      aria-label={`${s.label} column`}
      style={{ background: '#E6EDEF', borderRadius: 16, padding: 10, minWidth: 0 }}
    >
      <header
        style={{
          background: s.color,
          color: s.text,
          borderRadius: 12,
          padding: '10px 12px',
          marginBottom: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
          <span>{s.label}</span>
          <span className="mono" data-testid={`count-${stage}`}>
            {t.count}
          </span>
        </div>
        <div className="mono" style={{ fontSize: 12, marginTop: 4 }}>
          <span data-testid={`value-${stage}`} title={money(t.value)}>
            {money(t.value)}
          </span>{' '}
          ·{' '}
          <span data-testid={`expected-${stage}`} title={money(t.expected)}>
            {money(t.expected)} exp.
          </span>
        </div>
      </header>
      <SortableContext
        id={stage}
        items={deals.map((d) => d.id)}
        strategy={verticalListSortingStrategy}
      >
        <div ref={setNodeRef} style={{ minHeight: 80 }}>
          {deals.map((d) => (
            <Card key={d.id} deal={d} today={today} />
          ))}
          {deals.length === 0 && (
            <div className="muted" style={{ fontSize: 12, padding: 10 }}>
              No deals here. Drag one in or add one.
            </div>
          )}
        </div>
      </SortableContext>
      {hidden > 0 && (
        <div className="muted" style={{ fontSize: 12, padding: '4px 6px' }}>
          Showing the last 90 days. <Link to="/deals">{hidden} more in Deals.</Link>
        </div>
      )}
      <button
        className="btn ghost small"
        style={{ width: '100%', marginTop: 6, background: '#fff' }}
        onClick={onAdd}
      >
        Add deal
      </button>
    </section>
  );
}

export default function Pipeline() {
  const qc = useQueryClient();
  const today = todayIso();
  const { data: deals = [], refetch } = useQuery({
    queryKey: ['deals'],
    queryFn: () => api.deals(),
  });
  const [adding, setAdding] = useState<Stage | null>(null);
  const [active, setActive] = useState<Deal | null>(null);
  const [error, setError] = useState('');
  // While dragging, a local copy of the columns so cards move between columns as you drag.
  const [draft, setDraft] = useState<Record<Stage, Deal[]> | null>(null);
  const cols = useMemo(() => toColumns(deals, today), [deals, today]);
  const shown = draft ?? cols;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const board = boardTotals(deals);

  const hidden = (stage: Stage) =>
    deals.filter((d) => d.stage === stage).length - cols[stage].length;
  const findStage = (id: string | number, c: Record<Stage, Deal[]>): Stage | null => {
    if (typeof id === 'string' && id.startsWith('col-')) return id.slice(4) as Stage;
    return STAGES.find((s) => c[s.key].some((d) => d.id === id))?.key ?? null;
  };

  const onStart = (e: DragStartEvent) => {
    dragging = true;
    setActive(deals.find((d) => d.id === e.active.id) ?? null);
    setDraft(cols);
  };

  const onOver = (e: DragOverEvent) => {
    if (!draft || !e.over) return;
    const from = findStage(e.active.id, draft);
    const to = findStage(e.over.id, draft);
    if (!from || !to || from === to) return;
    const card = draft[from].find((d) => d.id === e.active.id)!;
    const target = draft[to];
    const overIndex = target.findIndex((d) => d.id === e.over!.id);
    // Drop below the card under the pointer when the dragged card is past its middle.
    const r = e.active.rect.current.translated;
    const below =
      r && overIndex >= 0 && r.top + r.height / 2 > e.over.rect.top + e.over.rect.height / 2;
    const index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : target.length;
    // One column change per frame: the move shifts the layout, which can make the
    // card look like it's over the old column again and bounce it back forever.
    if (moving) return;
    moving = true;
    requestAnimationFrame(() => {
      moving = false;
    });
    setDraft({
      ...draft,
      [from]: draft[from].filter((d) => d.id !== card.id),
      [to]: [...target.slice(0, index), { ...card, stage: to }, ...target.slice(index)],
    });
  };

  const onEnd = async (e: DragEndEvent) => {
    dragging = false;
    lastDrop = Date.now();
    const c = draft;
    setActive(null);
    setDraft(null);
    if (!c || !e.over) return;
    const id = e.active.id as number;
    const stage = findStage(id, c)!;
    const list = dropInto(c[stage], id, e.over.id);
    const index = list.findIndex((d) => d.id === id);
    const original = deals.find((d) => d.id === id)!;
    const others = list.filter((d) => d.id !== id);
    const { before_id, after_id } = neighbours(others, index);
    if (original.stage === stage && sameOrder(list, cols[stage])) return;
    // Show the move at once, so the totals change straight away.
    const moved = movedDeal(original, stage, positionAt(others, index), today);
    qc.setQueryData<Deal[]>(['deals'], (old = []) => old.map((d) => (d.id === id ? moved : d)));
    try {
      await api.moveDeal(id, stage, before_id, after_id);
      qc.invalidateQueries();
    } catch {
      setError('That move could not be saved. The board has been reloaded.');
      setTimeout(() => setError(''), 5000);
      await refetch();
    }
  };

  return (
    <div className="wrap">
      <div className="head">
        <h1 className="serif" style={{ fontSize: 40 }}>
          Pipeline
        </h1>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '220px 220px 1fr',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div className="panel" style={{ padding: 18 }}>
          <div className="muted" style={{ fontSize: 12 }}>
            Open pipeline
          </div>
          <div className="mono" style={{ fontSize: 24, fontWeight: 600 }} data-testid="board-value">
            {money(board.value)}
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            {board.count} open deals
          </div>
        </div>
        <div className="panel" style={{ padding: 18 }}>
          <div className="muted" style={{ fontSize: 12 }}>
            Expected revenue
          </div>
          <div
            className="mono"
            style={{ fontSize: 24, fontWeight: 600 }}
            data-testid="board-expected"
          >
            {money(board.expected)}
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            Value × probability
          </div>
        </div>
        <div className="panel" style={{ padding: 18 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>
            Open value by stage
          </div>
          <div style={{ display: 'flex', height: 18, borderRadius: 9, overflow: 'hidden' }}>
            {STAGES.slice(0, 4).map((s) => {
              const v = totals(cols[s.key]).value;
              return v ? (
                <div
                  key={s.key}
                  title={`${s.label}: ${money(v)}`}
                  style={{ flex: v, background: s.color }}
                />
              ) : null;
            })}
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 8, fontSize: 12 }}>
            {STAGES.slice(0, 4).map((s) => (
              <span key={s.key}>
                <i
                  style={{
                    display: 'inline-block',
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    background: s.color,
                    marginRight: 4,
                  }}
                />
                {s.label} <span className="mono">{moneyShort(totals(cols[s.key]).value)}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onStart}
        onDragOver={onOver}
        onDragEnd={onEnd}
        onDragCancel={() => {
          dragging = false;
          lastDrop = Date.now();
          setDraft(null);
          setActive(null);
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
            gap: 12,
            alignItems: 'start',
          }}
        >
          {STAGES.map((s) => (
            <Column
              key={s.key}
              stage={s.key}
              deals={shown[s.key]}
              today={today}
              hidden={hidden(s.key)}
              onAdd={() => setAdding(s.key)}
            />
          ))}
        </div>
        <DragOverlay>
          {active && (
            <div
              style={{
                background: '#fff',
                borderRadius: 12,
                padding: 12,
                boxShadow: '0 8px 24px rgba(7,59,76,.2)',
                fontWeight: 600,
              }}
            >
              {active.name}
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {adding && (
        <SidePanel title="Add deal" onClose={() => setAdding(null)}>
          <DealForm stage={adding} onDone={() => setAdding(null)} />
        </SidePanel>
      )}
      {error && (
        <div className="toast" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
