from datetime import date

import pytest
from sqlalchemy import func, select

from backend import rules, seed
from backend.dashboard import build_dashboard
from backend.db import activities, contacts, deals, get_engine, organizations

TODAY = date(2026, 12, 15)


def counts(engine):
    with engine.connect() as conn:
        return {
            t.name: conn.execute(select(func.count()).select_from(t)).scalar()
            for t in (organizations, contacts, deals, activities)
        }


def dump(engine):
    with engine.connect() as conn:
        out = {}
        for t in (organizations, contacts, deals, activities):
            cols = [c for c in t.c if c.name not in ("created_at", "updated_at")]
            out[t.name] = [tuple(r) for r in conn.execute(select(*cols).order_by(t.c.id))]
        return out


def test_counts_and_shape():
    engine = get_engine()
    seed.reset(engine, TODAY)
    n = counts(engine)
    assert 23 <= n["organizations"] <= 27
    assert 65 <= n["contacts"] <= 75
    assert 75 <= n["deals"] <= 85
    assert 240 <= n["activities"] <= 260
    with engine.connect() as conn:
        dash = build_dashboard(conn, TODAY)
        assert 4 <= dash["figures"]["late_deals"] <= 5
        assert len(dash["follow_ups"]["overdue"]) == 5
        assert len(dash["follow_ups"]["upcoming"]) == 8
        assert dash["figures"]["revenue_won_this_month"] > 0
        closed = (
            conn.execute(select(deals.c.id).where(deals.c.stage.in_(rules.CLOSED_STAGES)))
            .scalars()
            .all()
        )
        with_entry = set(
            conn.execute(select(activities.c.deal_id).where(activities.c.type == "stage"))
            .scalars()
            .all()
        )
        assert closed and all(d in with_entry for d in closed)
        statuses = set(conn.execute(select(contacts.c.status)).scalars().all())
        assert statuses == {"lead", "qualified", "customer"}
        stages = set(conn.execute(select(deals.c.stage)).scalars().all())
        assert stages == set(rules.STAGES)
        values = conn.execute(select(deals.c.value_usd)).scalars().all()
        assert min(values) >= 2500 and max(values) <= 85000


def test_same_data_each_run():
    engine = get_engine()
    seed.reset(engine, TODAY)
    first = dump(engine)
    seed.reset(engine, TODAY)
    assert dump(engine) == first


def test_first_start_only():
    engine = get_engine()
    assert seed.seed_if_first_start(engine) is True
    assert counts(engine)["deals"] > 0
    with engine.begin() as conn:
        for t in (activities, deals, contacts, organizations):
            conn.execute(t.delete())
    assert seed.seed_if_first_start(engine) is False
    assert counts(engine) == {"organizations": 0, "contacts": 0, "deals": 0, "activities": 0}


def test_failed_reset_keeps_old_data(monkeypatch):
    engine = get_engine()
    seed.reset(engine, TODAY)
    before = dump(engine)

    def boom(conn, today):
        conn.execute(organizations.insert().values(name="half", created_at=TODAY, updated_at=TODAY))
        raise RuntimeError("disk full")

    monkeypatch.setattr(seed, "_insert", boom)
    with pytest.raises(RuntimeError):
        seed.reset(engine, TODAY)
    assert dump(engine) == before


def test_app_start_seeds(client):
    from fastapi.testclient import TestClient

    from backend.main import app

    with TestClient(app) as c:
        assert len(c.get("/api/deals").json()) > 0
