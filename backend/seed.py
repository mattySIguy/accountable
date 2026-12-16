"""Sample data for a small data and BI consulting firm.

Dates are relative to `today`, and a fixed random seed makes every run the same.
Run with `npm run seed` (or `python -m backend.seed`) to wipe and reload.
"""

import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, Engine, func, select

from backend import rules
from backend.db import activities, contacts, deals, get_engine, inserted_id, meta, organizations

ORGS = [
    ("Riverbend Family Clinic", "Healthcare", "riverbendclinic.com"),
    ("St. Agnes Hospital", "Healthcare", "stagneshospital.org"),
    ("Northgate Health System", "Healthcare", "northgatehealth.org"),
    ("Lakeside Pediatrics", "Healthcare", "lakesidepeds.com"),
    ("Cedar Valley Medical Center", "Healthcare", "cedarvalleymc.org"),
    ("Harborview Dental Group", "Healthcare", "harborviewdental.com"),
    ("Summit Orthopedics", "Healthcare", "summitortho.com"),
    ("Brightpath Home Care", "Healthcare", "brightpathcare.com"),
    ("Kessler Manufacturing", "Manufacturing", "kesslermfg.com"),
    ("Apex Precision Parts", "Manufacturing", "apexprecision.com"),
    ("Ironwood Fabrication", "Manufacturing", "ironwoodfab.com"),
    ("Delta Plastics", "Manufacturing", "deltaplastics.com"),
    ("Bluewater Logistics", "Logistics", "bluewaterlogistics.com"),
    ("Swift Route Freight", "Logistics", "swiftroute.com"),
    ("Meridian Warehousing", "Logistics", "meridianwh.com"),
    ("Copperline Software", "Software", "copperline.io"),
    ("Nimbus Analytics", "Software", "nimbusanalytics.io"),
    ("Brightloop Labs", "Software", "brightloop.dev"),
    ("Fieldstone Systems", "Software", "fieldstonesys.com"),
    ("Hale & Moreno LLP", "Legal", "halemoreno.com"),
    ("Open Hands Foundation", "Nonprofit", "openhands.org"),
    ("Granite State Credit Union", "Finance", "granitecu.org"),
    ("Pinecrest Senior Living", "Healthcare", "pinecrestliving.com"),
    ("Westfield Urgent Care", "Healthcare", "westfielduc.com"),
    ("Tidewater Distribution", "Logistics", "tidewaterdist.com"),
]

FIRST = [
    "Dana",
    "Marcus",
    "Priya",
    "Elena",
    "James",
    "Aisha",
    "Tom",
    "Grace",
    "Luis",
    "Hannah",
    "Kevin",
    "Mei",
    "Omar",
    "Sarah",
    "Daniel",
    "Fatima",
    "Ryan",
    "Chloe",
    "Victor",
    "Nina",
    "Ben",
    "Rosa",
    "Arjun",
    "Laura",
    "Sam",
]
LAST = [
    "Reyes",
    "Chen",
    "Patel",
    "Novak",
    "Okafor",
    "Brooks",
    "Lindqvist",
    "Morales",
    "Kim",
    "Fischer",
    "Haddad",
    "Turner",
    "Nguyen",
    "Walsh",
    "Romero",
    "Singh",
    "Baker",
    "Duarte",
    "Ito",
    "Hughes",
]
TITLES = [
    "Practice Manager",
    "Director of Operations",
    "CFO",
    "Head of Finance",
    "IT Director",
    "Clinical Operations Lead",
    "Revenue Cycle Manager",
    "COO",
    "Data Manager",
    "Controller",
    "VP Operations",
    "Office Manager",
    "Quality Director",
    "Supply Chain Manager",
]
DEAL_NAMES = [
    "Patient wait-time dashboard",
    "Power BI rollout",
    "Monthly finance reporting",
    "CRM data cleanup",
    "Revenue cycle dashboard",
    "Bed occupancy report",
    "Inventory analytics",
    "Sales reporting refresh",
    "Data warehouse setup",
    "KPI scorecard",
    "Claims denial analysis",
    "Shipment tracking dashboard",
    "Board reporting pack",
    "Staffing forecast model",
    "Donor reporting",
    "Power BI training",
    "Excel to Power BI migration",
    "Quality metrics dashboard",
    "Cash flow reporting",
    "Data audit",
]
NOTES = {
    "call": [
        "Intro call about their reporting needs",
        "Walked through the demo dashboard",
        "Discussed scope and timeline",
        "Checked in on the data access request",
        "Talked through pricing options",
        "Follow-up call after the proposal",
    ],
    "email": [
        "Sent the proposal",
        "Shared sample reports",
        "Sent the statement of work",
        "Answered questions about Power BI licences",
        "Sent meeting notes",
        "Shared the project plan",
    ],
    "note": [
        "Decision expected after their board meeting",
        "Budget approved for next quarter",
        "They use Excel exports today",
        "Needs sign-off from IT",
        "Competing quote from a larger firm",
        "Wants a pilot before a full rollout",
    ],
}

N_CONTACTS = 70
N_WON, N_LOST, N_OPEN = 30, 15, 35
N_LATE = 5
N_OVERDUE, N_UPCOMING = 5, 8
N_ACTIVITIES = 250


def _at(day: date, rng: random.Random, today: date) -> datetime:
    """A working-hours time on `day`. Today's entries go just after midnight so none is in the future."""
    hour, minute = rng.randint(8, 17), rng.choice([0, 15, 30, 45])
    if day >= today:
        return datetime.combine(today, time(0, 1))
    return datetime.combine(day, time(hour, minute))


def _insert_organizations(conn: Connection, start: datetime) -> list[int]:
    org_ids = []
    for name, industry, site in ORGS:
        r = conn.execute(
            organizations.insert().values(
                name=name,
                industry=industry,
                website=site,
                notes=None,
                created_at=start,
                updated_at=start,
            )
        )
        org_ids.append(inserted_id(r))
    return org_ids


def _unique_name(rng: random.Random, used: set[str]) -> str:
    while True:
        name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
        if name not in used:
            used.add(name)
            return name


def _insert_contacts(
    conn: Connection, rng: random.Random, org_ids: list[int], start: datetime
) -> list[tuple[int, str, int]]:
    statuses = ["lead"] * 25 + ["qualified"] * 20 + ["customer"] * 25
    rng.shuffle(statuses)
    used: set[str] = set()
    contact_rows = []
    for i in range(N_CONTACTS):
        org_id = org_ids[i % len(org_ids)] if i < len(org_ids) * 2 else rng.choice(org_ids)
        name = _unique_name(rng, used)
        first, last = name.lower().split(" ")
        domain = ORGS[org_ids.index(org_id)][2]
        r = conn.execute(
            contacts.insert().values(
                name=name,
                email=f"{first}.{last}@{domain}",
                phone=f"(555) {rng.randint(200, 899)}-{rng.randint(1000, 9999)}",
                job_title=rng.choice(TITLES),
                organization_id=org_id,
                status=statuses[i],
                created_at=start,
                updated_at=start,
            )
        )
        contact_rows.append((inserted_id(r), name, org_id))
    return contact_rows


def _plan_deals(rng: random.Random, today: date) -> list[tuple[str, date]]:
    """Stage and close date per deal, with exactly N_LATE open deals past their close date."""
    plan: list[tuple[str, date]] = []
    for i in range(N_WON):
        # A few won this month, the rest spread over the past 12 months.
        if i < 3:
            offset = rng.randint(1, today.day - 1) if today.day > 1 else 0
        else:
            offset = rng.randint(0, 350)
        plan.append(("won", today - timedelta(days=offset)))
    for _ in range(N_LOST):
        plan.append(("lost", today - timedelta(days=rng.randint(0, 350))))
    open_stages = ["new"] * 8 + ["qualified"] * 9 + ["proposal"] * 10 + ["negotiation"] * 8
    for i, stage in enumerate(open_stages):
        if i % 7 == 3 and sum(1 for s, d in plan if rules.is_late(s, d, today)) < N_LATE:
            close = today - timedelta(days=rng.randint(3, 40))
        else:
            close = today + timedelta(days=rng.randint(7, 150))
        plan.append((stage, close))
    late_now = sum(1 for s, d in plan if rules.is_late(s, d, today))
    for idx in range(len(plan) - 1, -1, -1):
        if late_now >= N_LATE:
            break
        s, d = plan[idx]
        if rules.is_open(s) and not rules.is_late(s, d, today):
            plan[idx] = (s, today - timedelta(days=rng.randint(3, 40)))
            late_now += 1
    return plan


def _insert_deals(
    conn: Connection,
    rng: random.Random,
    today: date,
    org_ids: list[int],
    contacts_by_org: dict[int, list[int]],
) -> list[tuple[int, str, date, int | None]]:
    deal_rows = []
    position = {s: 0.0 for s in rules.STAGES}
    for i, (stage, close) in enumerate(_plan_deals(rng, today)):
        org_id = rng.choice(org_ids)
        people = contacts_by_org[org_id]
        contact_id = rng.choice(people) if people and rng.random() < 0.9 else None
        value = rng.randint(5, 170) * 500
        position[stage] += 1
        created = datetime.combine(
            min(close, today) - timedelta(days=rng.randint(20, 90)), time(10)
        )
        r = conn.execute(
            deals.insert().values(
                name=DEAL_NAMES[i % len(DEAL_NAMES)],
                organization_id=org_id,
                contact_id=contact_id,
                stage=stage,
                value_usd=value,
                probability=rules.stage_probability(stage),
                close_date=close,
                position=position[stage],
                created_at=created,
                updated_at=created,
            )
        )
        deal_rows.append((inserted_id(r), stage, close, contact_id))
    return deal_rows


def _activity(type_, desc, when, contact_id=None, deal_id=None, fu=None, done=False) -> dict:
    return {
        "type": type_,
        "description": desc,
        "occurred_at": when,
        "contact_id": contact_id,
        "deal_id": deal_id,
        "deleted_contact_name": None,
        "follow_up_date": fu,
        "follow_up_done": done,
        "created_at": when,
        "updated_at": when,
    }


def _stage_entries(rng: random.Random, today: date, deal_rows) -> list[dict]:
    """A stage entry for every closed deal, and every open deal past New."""
    order = rules.STAGES[:4]
    acts = []
    for deal_id, stage, close, contact_id in deal_rows:
        if stage in rules.CLOSED_STAGES:
            prev = rng.choice(["proposal", "negotiation"])
            day = min(close, today)
        elif stage != "new":
            prev = order[order.index(stage) - 1]
            day = today - timedelta(days=rng.randint(1, 30))
        else:
            continue
        text = rules.stage_entry_text(prev, stage)
        acts.append(_activity("stage", text, _at(day, rng, today), contact_id, deal_id))
    return acts


def _open_follow_ups(rng: random.Random, today: date, contact_rows) -> list[dict]:
    """Exactly N_OVERDUE overdue follow-ups and N_UPCOMING in the next two weeks."""
    acts = []
    for i in range(N_OVERDUE + N_UPCOMING):
        cid, _, _ = contact_rows[(i * 5) % len(contact_rows)]
        t = rng.choice(["call", "email", "note"])
        if i < N_OVERDUE:
            fu = today - timedelta(days=rng.randint(1, 12))
        else:
            fu = today + timedelta(days=rng.randint(1, 13))
        when = _at(today - timedelta(days=rng.randint(15, 30)), rng, today)
        acts.append(_activity(t, rng.choice(NOTES[t]), when, cid, None, fu, False))
    return acts


def _past_activity(rng: random.Random, today: date, deal_rows, contact_rows) -> dict:
    """A past note, call or email, sometimes with a follow-up already done."""
    t = rng.choice(["call", "call", "email", "email", "note"])
    when = _at(today - timedelta(days=rng.randint(1, 120)), rng, today)
    if rng.random() < 0.5:
        deal_id, _, _, contact_id = rng.choice(deal_rows)
    else:
        contact_id, _, _ = rng.choice(contact_rows)
        deal_id = None
    fu = None
    done = False
    if rng.random() < 0.15:
        fu = (when + timedelta(days=rng.randint(2, 10))).date()
        done = True
    return _activity(t, rng.choice(NOTES[t]), when, contact_id, deal_id, fu, done)


def _insert(conn: Connection, today: date) -> None:
    rng = random.Random(2026)
    start = datetime.combine(today - timedelta(days=400), time(9))
    org_ids = _insert_organizations(conn, start)
    contact_rows = _insert_contacts(conn, rng, org_ids, start)
    contacts_by_org: dict[int, list[int]] = {o: [] for o in org_ids}
    for cid, _, org_id in contact_rows:
        contacts_by_org[org_id].append(cid)
    deal_rows = _insert_deals(conn, rng, today, org_ids, contacts_by_org)
    acts = _stage_entries(rng, today, deal_rows) + _open_follow_ups(rng, today, contact_rows)
    while len(acts) < N_ACTIVITIES:
        acts.append(_past_activity(rng, today, deal_rows, contact_rows))
    conn.execute(activities.insert(), acts)


def _wipe(conn: Connection) -> None:
    conn.execute(activities.delete())
    conn.execute(deals.delete())
    conn.execute(contacts.delete())
    conn.execute(organizations.delete())


def _mark_setup_done(conn: Connection) -> None:
    conn.execute(meta.delete())
    conn.execute(meta.insert().values(id=1, first_setup_done=True))


def reset(engine: Engine, today: date | None = None) -> None:
    """Wipe and reload in one transaction: if anything fails, the old data stays."""
    with engine.begin() as conn:
        _wipe(conn)
        _insert(conn, today or date.today())
        _mark_setup_done(conn)


def seed_if_first_start(engine: Engine, today: date | None = None) -> bool:
    """Seed only the very first time. Deleting every record later does not bring the samples back."""
    with engine.begin() as conn:
        row = conn.execute(select(meta.c.first_setup_done).where(meta.c.id == 1)).first()
        if row is not None and row.first_setup_done:
            return False
        has_data = conn.execute(select(func.count()).select_from(organizations)).scalar()
        if not has_data:
            _insert(conn, today or date.today())
        _mark_setup_done(conn)
    return True


def main() -> None:
    engine = get_engine()
    reset(engine)
    print(f"Sample data loaded into {engine.url.database}")


if __name__ == "__main__":
    main()
