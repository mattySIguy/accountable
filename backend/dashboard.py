"""Builds the GET /api/dashboard response."""

from datetime import date, timedelta
from typing import Any

from sqlalchemy import Connection, and_, select

from backend import repo, rules
from backend.db import activities, deals


def _month_key(d: date) -> str:
    return f"{d.year:04d}-{d.month:02d}"


def last_12_months(today: date) -> list[str]:
    keys = []
    y, m = today.year, today.month
    for _ in range(12):
        keys.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            y, m = y - 1, 12
    return list(reversed(keys))


def build_dashboard(conn: Connection, today: date) -> dict:
    rows = [dict(r._mapping) for r in conn.execute(select(deals))]
    this_month = _month_key(today)

    open_deals = [d for d in rows if rules.is_open(d["stage"])]
    won = [d for d in rows if d["stage"] == "won" and d["close_date"]]
    lost = [d for d in rows if d["stage"] == "lost" and d["close_date"]]

    won_this_month = [
        d for d in won if _month_key(d["close_date"]) == this_month and d["close_date"] <= today
    ]

    months = last_12_months(today)
    monthly: dict[str, dict[str, Any]] = {
        k: {"month": k, "revenue": 0, "won": 0, "lost": 0} for k in months
    }
    for d in won:
        k = _month_key(d["close_date"])
        if k in monthly and d["close_date"] <= today:
            monthly[k]["revenue"] += d["value_usd"]
            monthly[k]["won"] += 1
    for d in lost:
        k = _month_key(d["close_date"])
        if k in monthly and d["close_date"] <= today:
            monthly[k]["lost"] += 1

    funnel = []
    for stage in rules.OPEN_STAGES:
        ds = [d for d in open_deals if d["stage"] == stage]
        funnel.append(
            {
                "stage": stage,
                "count": len(ds),
                "value": sum(d["value_usd"] for d in ds),
                "expected": round(
                    sum(rules.expected(d["value_usd"], d["probability"]) for d in ds), 2
                ),
            }
        )

    fu_rows = [
        dict(r._mapping)
        for r in conn.execute(
            repo._activity_select()
            .where(
                and_(
                    activities.c.follow_up_date.is_not(None),
                    activities.c.follow_up_done.is_(False),
                    activities.c.follow_up_date <= today + timedelta(days=rules.FOLLOW_UP_DAYS),
                )
            )
            .order_by(activities.c.follow_up_date, activities.c.id)
        )
    ]
    overdue = [a for a in fu_rows if a["follow_up_date"] < today]
    upcoming = [a for a in fu_rows if a["follow_up_date"] >= today]

    recent = [
        dict(r._mapping)
        for r in conn.execute(
            repo._activity_select()
            .order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
            .limit(10)
        )
    ]

    return {
        "today": today,
        "figures": {
            "revenue_won_this_month": sum(d["value_usd"] for d in won_this_month),
            "won_this_month_count": len(won_this_month),
            "open_pipeline_value": sum(d["value_usd"] for d in open_deals),
            "open_deal_count": len(open_deals),
            "expected_revenue": round(
                sum(rules.expected(d["value_usd"], d["probability"]) for d in open_deals), 2
            ),
            "overdue_follow_ups": len(overdue),
            "late_deals": sum(
                1 for d in open_deals if rules.is_late(d["stage"], d["close_date"], today)
            ),
        },
        "monthly": list(monthly.values()),
        "funnel": funnel,
        "recent": recent,
        "follow_ups": {"overdue": overdue, "upcoming": upcoming},
    }
