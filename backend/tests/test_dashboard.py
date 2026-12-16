from datetime import date

from sqlalchemy import update

from backend.dashboard import build_dashboard, last_12_months
from backend.db import activities, deals, get_engine

TODAY = date(2026, 12, 15)


def board(today=TODAY):
    with get_engine().connect() as conn:
        return build_dashboard(conn, today)


def set_deal(deal_id, **values):
    with get_engine().begin() as conn:
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))


def set_activity(activity_id, **values):
    with get_engine().begin() as conn:
        conn.execute(update(activities).where(activities.c.id == activity_id).values(**values))


def test_headline_figures(client, make):
    org = make.org()
    w1 = make.deal(org["id"], "W1", value_usd=12000)
    set_deal(w1["id"], stage="won", probability=100, close_date=date(2026, 12, 3))
    w_old = make.deal(org["id"], "Wold", value_usd=5000)
    set_deal(w_old["id"], stage="won", probability=100, close_date=date(2026, 11, 30))
    make.deal(org["id"], "P", value_usd=10000, stage="proposal")  # 40% -> 4,000
    make.deal(org["id"], "N", value_usd=20000, stage="negotiation")  # 70% -> 14,000
    f = board()["figures"]
    assert f["revenue_won_this_month"] == 12000
    assert f["open_pipeline_value"] == 30000
    assert f["expected_revenue"] == 18000


def test_saved_probability_used(client, make):
    org = make.org()
    make.deal(org["id"], value_usd=10000, stage="proposal", probability=10)
    assert board()["figures"]["expected_revenue"] == 1000
    assert board()["funnel"][2] == {
        "stage": "proposal",
        "count": 1,
        "value": 10000,
        "expected": 1000,
    }


def test_twelve_months(client, make):
    assert last_12_months(TODAY)[0] == "2026-01" and last_12_months(TODAY)[-1] == "2026-12"
    assert last_12_months(date(2026, 1, 31))[0] == "2025-02"
    org = make.org()
    a = make.deal(org["id"], "A", value_usd=1000)
    set_deal(a["id"], stage="won", close_date=date(2026, 1, 1))
    b = make.deal(org["id"], "B", value_usd=1000)
    set_deal(b["id"], stage="won", close_date=date(2025, 12, 31))  # outside the window
    c = make.deal(org["id"], "C")
    set_deal(c["id"], stage="lost", close_date=date(2026, 12, 15))
    m = board()["monthly"]
    assert len(m) == 12
    assert m[0] == {"month": "2026-01", "revenue": 1000, "won": 1, "lost": 0}
    assert m[-1] == {"month": "2026-12", "revenue": 0, "won": 0, "lost": 1}


def test_funnel(client, make):
    org = make.org()
    make.deal(org["id"], "A", value_usd=1000)
    make.deal(org["id"], "B", value_usd=3000)
    make.deal(org["id"], "C", value_usd=5000, stage="qualified")
    f = board()["funnel"]
    assert [x["stage"] for x in f] == ["new", "qualified", "proposal", "negotiation"]
    assert f[0]["value"] == 4000 and f[0]["expected"] == 200
    assert f[1]["value"] == 5000 and f[1]["expected"] == 1000


def test_month_edges(client, make):
    org = make.org()
    d = make.deal(org["id"], value_usd=7000)
    set_deal(d["id"], stage="won", close_date=date(2026, 11, 30))
    # Last day of November: counts as this month.
    assert board(date(2026, 11, 30))["figures"]["revenue_won_this_month"] == 7000
    # Just after midnight on 1 December: not this month any more.
    assert board(date(2026, 12, 1))["figures"]["revenue_won_this_month"] == 0


def test_follow_up_cutoffs(client, make):
    org = make.org()
    c = make.contact(org["id"])
    due = {
        "yesterday": date(2026, 12, 14),
        "today": date(2026, 12, 15),
        "day14": date(2026, 12, 29),
        "day15": date(2026, 12, 30),
    }
    ids = {}
    for label, when in due.items():
        ids[label] = make.activity(
            contact_id=c["id"], description=label, follow_up_date=when.isoformat()
        )["id"]
    done = make.activity(contact_id=c["id"], description="done", follow_up_date="2026-12-10")
    set_activity(done["id"], follow_up_done=True)
    fu = board()["follow_ups"]
    assert [a["description"] for a in fu["overdue"]] == ["yesterday"]
    assert [a["description"] for a in fu["upcoming"]] == ["today", "day14"]
    assert board()["figures"]["overdue_follow_ups"] == 1


def test_recent_activity(client, make):
    org = make.org()
    c = make.contact(org["id"], "Dana Reyes")
    gone = make.contact(org["id"], "Sam Ito")
    for i in range(11):
        make.activity(
            contact_id=c["id"], description=f"a{i}", occurred_at=f"2026-01-{i + 1:02d}T09:00:00"
        )
    make.activity(contact_id=gone["id"], description="kept", occurred_at="2026-11-01T09:00:00")
    client.delete(f"/api/contacts/{gone['id']}")
    d = make.deal(org["id"])
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "qualified"})
    r = board()["recent"]
    assert len(r) == 10
    assert r[0]["type"] == "stage" and r[0]["deal_id"] == d["id"]
    assert r[1]["deleted_contact_name"] == "Sam Ito"


def test_figures_follow_changes(client, make):
    org = make.org()
    c = make.contact(org["id"])
    d = make.deal(org["id"], value_usd=9000, stage="negotiation")
    today = date.today()
    before = client.get("/api/dashboard").json()
    assert before["figures"]["revenue_won_this_month"] == 0
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "won"})
    after = client.get("/api/dashboard").json()
    assert after["figures"]["revenue_won_this_month"] == 9000
    assert after["monthly"][-1]["revenue"] == 9000
    make.activity(contact_id=c["id"], follow_up_date=today.isoformat())
    assert len(client.get("/api/dashboard").json()["follow_ups"]["upcoming"]) == 1
