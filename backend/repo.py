"""All database reads and writes. One function per action; each runs in one transaction."""

from datetime import date, datetime

from fastapi import HTTPException
from sqlalchemy import Connection, and_, func, select

from backend import rules
from backend.db import activities, contacts, deals, inserted_id, organizations


def now() -> datetime:
    return datetime.now().replace(microsecond=0)


def not_found(kind: str) -> HTTPException:
    return HTTPException(404, f"{kind} not found")


def invalid(field: str, msg: str) -> HTTPException:
    return HTTPException(422, [{"loc": ["body", field], "msg": msg, "type": "value_error"}])


def _row(row) -> dict | None:
    return dict(row._mapping) if row is not None else None


def _rows(result) -> list[dict]:
    return [dict(r._mapping) for r in result]


# ---------- organizations ----------


def _org_select():
    contact_count = (
        select(func.count())
        .where(contacts.c.organization_id == organizations.c.id)
        .scalar_subquery()
    )
    deal_count = (
        select(func.count()).where(deals.c.organization_id == organizations.c.id).scalar_subquery()
    )
    return select(
        organizations, contact_count.label("contact_count"), deal_count.label("deal_count")
    )


def list_organizations(conn: Connection) -> list[dict]:
    return _rows(conn.execute(_org_select().order_by(organizations.c.name)))


def get_organization(conn: Connection, org_id: int) -> dict:
    row = _row(conn.execute(_org_select().where(organizations.c.id == org_id)).first())
    if row is None:
        raise not_found("Organization")
    return row


def create_organization(conn: Connection, data: dict) -> dict:
    t = now()
    new_id = inserted_id(
        conn.execute(organizations.insert().values(**data, created_at=t, updated_at=t))
    )
    return get_organization(conn, new_id)


def update_organization(conn: Connection, org_id: int, data: dict) -> dict:
    get_organization(conn, org_id)
    conn.execute(
        organizations.update().where(organizations.c.id == org_id).values(**data, updated_at=now())
    )
    return get_organization(conn, org_id)


def organization_links(conn: Connection, org_id: int) -> dict:
    c = conn.execute(
        select(contacts.c.id, contacts.c.name)
        .where(contacts.c.organization_id == org_id)
        .order_by(contacts.c.name)
    )
    d = conn.execute(
        select(deals.c.id, deals.c.name)
        .where(deals.c.organization_id == org_id)
        .order_by(deals.c.name)
    )
    return {"contacts": _rows(c), "deals": _rows(d)}


def delete_organization(conn: Connection, org_id: int) -> None:
    get_organization(conn, org_id)
    links = organization_links(conn, org_id)
    if links["contacts"] or links["deals"]:
        raise HTTPException(
            409,
            {"message": "This organization still has contacts or deals.", **links},
        )
    conn.execute(organizations.delete().where(organizations.c.id == org_id))


# ---------- contacts ----------


def _contact_select():
    return select(contacts, organizations.c.name.label("organization_name")).join(
        organizations, contacts.c.organization_id == organizations.c.id
    )


def list_contacts(
    conn: Connection, status: str | None = None, organization_id: int | None = None
) -> list[dict]:
    q = _contact_select().order_by(contacts.c.name)
    if status:
        q = q.where(contacts.c.status == status)
    if organization_id:
        q = q.where(contacts.c.organization_id == organization_id)
    return _rows(conn.execute(q))


def get_contact(conn: Connection, contact_id: int) -> dict:
    row = _row(conn.execute(_contact_select().where(contacts.c.id == contact_id)).first())
    if row is None:
        raise not_found("Contact")
    return row


def _check_org(conn: Connection, org_id: int) -> None:
    if conn.execute(select(organizations.c.id).where(organizations.c.id == org_id)).first() is None:
        raise invalid("organization_id", "Organization not found")


def create_contact(conn: Connection, data: dict) -> dict:
    _check_org(conn, data["organization_id"])
    t = now()
    new_id = inserted_id(conn.execute(contacts.insert().values(**data, created_at=t, updated_at=t)))
    return get_contact(conn, new_id)


def update_contact(conn: Connection, contact_id: int, data: dict) -> dict:
    old = get_contact(conn, contact_id)
    _check_org(conn, data["organization_id"])
    conn.execute(
        contacts.update().where(contacts.c.id == contact_id).values(**data, updated_at=now())
    )
    if data["organization_id"] != old["organization_id"]:
        # They no longer work at the old organization, so they can't be main contact on its deals.
        conn.execute(
            deals.update()
            .where(
                and_(
                    deals.c.organization_id == old["organization_id"],
                    deals.c.contact_id == contact_id,
                )
            )
            .values(contact_id=None, updated_at=now())
        )
    return get_contact(conn, contact_id)


def delete_contact(conn: Connection, contact_id: int) -> None:
    c = get_contact(conn, contact_id)
    conn.execute(
        activities.update()
        .where(activities.c.contact_id == contact_id)
        .values(deleted_contact_name=c["name"])
    )
    conn.execute(contacts.delete().where(contacts.c.id == contact_id))


# ---------- deals ----------


def _deal_select():
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .join(organizations, deals.c.organization_id == organizations.c.id)
        .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
    )


def list_deals(
    conn: Connection, organization_id: int | None = None, contact_id: int | None = None
) -> list[dict]:
    q = _deal_select().order_by(deals.c.stage, deals.c.position)
    if organization_id:
        q = q.where(deals.c.organization_id == organization_id)
    if contact_id:
        q = q.where(deals.c.contact_id == contact_id)
    return _rows(conn.execute(q))


def get_deal(conn: Connection, deal_id: int) -> dict:
    row = _row(conn.execute(_deal_select().where(deals.c.id == deal_id)).first())
    if row is None:
        raise not_found("Deal")
    return row


def _check_deal_contact(conn: Connection, org_id: int, contact_id: int | None) -> None:
    if contact_id is None:
        return
    row = conn.execute(
        select(contacts.c.organization_id).where(contacts.c.id == contact_id)
    ).first()
    if row is None:
        raise invalid("contact_id", "Contact not found")
    if row.organization_id != org_id:
        raise invalid("contact_id", "The main contact must work at the deal's organization")


def _column_positions(
    conn: Connection, stage: str, exclude_id: int | None = None
) -> list[tuple[int, float]]:
    q = (
        select(deals.c.id, deals.c.position)
        .where(deals.c.stage == stage)
        .order_by(deals.c.position, deals.c.id)
    )
    if exclude_id is not None:
        q = q.where(deals.c.id != exclude_id)
    return [(r.id, r.position) for r in conn.execute(q)]


def _top_of_column(conn: Connection, stage: str, exclude_id: int | None = None) -> float:
    return rules.top_position([p for _, p in _column_positions(conn, stage, exclude_id)])


def _write_stage_entry(conn: Connection, deal: dict, text: str) -> None:
    t = now()
    conn.execute(
        activities.insert().values(
            type="stage",
            description=text,
            occurred_at=t,
            deal_id=deal["id"],
            contact_id=deal["contact_id"],
            follow_up_done=False,
            created_at=t,
            updated_at=t,
        )
    )


def create_deal(conn: Connection, data: dict, today: date) -> dict:
    _check_org(conn, data["organization_id"])
    _check_deal_contact(conn, data["organization_id"], data.get("contact_id"))
    if data.get("probability") is None:
        data["probability"] = rules.stage_probability(data["stage"])
    if data.get("close_date") is None and data["stage"] in rules.CLOSED_STAGES:
        data["close_date"] = today
    t = now()
    new_id = inserted_id(
        conn.execute(
            deals.insert().values(
                **data, position=_top_of_column(conn, data["stage"]), created_at=t, updated_at=t
            )
        )
    )
    return get_deal(conn, new_id)


def update_deal(conn: Connection, deal_id: int, data: dict, today: date) -> dict:
    old = get_deal(conn, deal_id)
    _check_org(conn, data["organization_id"])
    _check_deal_contact(conn, data["organization_id"], data.get("contact_id"))
    if data.get("probability") is None:
        data["probability"] = old["probability"]
    changes, entry = rules.apply_stage_change(old, data["stage"], today)
    values = {**data, **changes}
    if entry:
        values["position"] = _top_of_column(conn, data["stage"], exclude_id=deal_id)
    conn.execute(deals.update().where(deals.c.id == deal_id).values(**values, updated_at=now()))
    if entry:
        _write_stage_entry(conn, {**old, **values}, entry)
    return get_deal(conn, deal_id)


def move_deal(
    conn: Connection,
    deal_id: int,
    stage: str,
    before_id: int | None,
    after_id: int | None,
    today: date,
) -> dict:
    old = get_deal(conn, deal_id)
    column = _column_positions(conn, stage, exclude_id=deal_id)
    pos_of = dict(column)
    for field, other in (("before_id", before_id), ("after_id", after_id)):
        if other is not None and other not in pos_of:
            raise invalid(field, "That deal is not in this column")
    before = pos_of.get(before_id) if before_id is not None else None
    after = pos_of.get(after_id) if after_id is not None else None
    position = rules.position_between(before, after)
    if position is None:
        new_pos = rules.renumber([i for i, _ in column])
        for other_id, p in new_pos.items():
            conn.execute(deals.update().where(deals.c.id == other_id).values(position=p))
        before = new_pos.get(before_id) if before_id is not None else None
        after = new_pos.get(after_id) if after_id is not None else None
        position = rules.position_between(before, after)
    changes, entry = rules.apply_stage_change(old, stage, today)
    conn.execute(
        deals.update()
        .where(deals.c.id == deal_id)
        .values(**changes, position=position, updated_at=now())
    )
    if entry:
        _write_stage_entry(conn, {**old, **changes}, entry)
    return get_deal(conn, deal_id)


def delete_deal(conn: Connection, deal_id: int) -> None:
    get_deal(conn, deal_id)
    conn.execute(deals.delete().where(deals.c.id == deal_id))


# ---------- activities ----------


def _activity_select():
    return (
        select(
            activities,
            contacts.c.name.label("contact_name"),
            deals.c.name.label("deal_name"),
        )
        .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
        .outerjoin(deals, activities.c.deal_id == deals.c.id)
    )


def list_activities(
    conn: Connection, contact_id: int | None = None, deal_id: int | None = None
) -> list[dict]:
    q = _activity_select().order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    if contact_id:
        q = q.where(activities.c.contact_id == contact_id)
    if deal_id:
        q = q.where(activities.c.deal_id == deal_id)
    return _rows(conn.execute(q))


def get_activity(conn: Connection, activity_id: int) -> dict:
    row = _row(conn.execute(_activity_select().where(activities.c.id == activity_id)).first())
    if row is None:
        raise not_found("Activity")
    return row


def _exists(conn: Connection, table, row_id: int) -> bool:
    return conn.execute(select(table.c.id).where(table.c.id == row_id)).first() is not None


def _check_activity_links(conn: Connection, data: dict) -> None:
    if data.get("contact_id") is not None and not _exists(conn, contacts, data["contact_id"]):
        raise invalid("contact_id", "Contact not found")
    if data.get("deal_id") is not None and not _exists(conn, deals, data["deal_id"]):
        raise invalid("deal_id", "Deal not found")


def create_activity(conn: Connection, data: dict) -> dict:
    if data["type"] == "stage":
        raise invalid("type", "Stage entries are written by the app")
    if data.get("contact_id") is None and data.get("deal_id") is None:
        raise invalid("contact_id", "An activity needs a contact or a deal")
    _check_activity_links(conn, data)
    if data.get("deal_id") is not None and data.get("contact_id") is None:
        # Logged from a deal: also link the deal's main contact (concern 1).
        data["contact_id"] = conn.execute(
            select(deals.c.contact_id).where(deals.c.id == data["deal_id"])
        ).scalar()
    t = now()
    data["occurred_at"] = data.get("occurred_at") or t
    new_id = inserted_id(
        conn.execute(activities.insert().values(**data, created_at=t, updated_at=t))
    )
    return get_activity(conn, new_id)


def update_activity(conn: Connection, activity_id: int, data: dict) -> dict:
    old = get_activity(conn, activity_id)
    if old["type"] == "stage":
        if data["type"] != "stage":
            raise invalid("type", "A stage entry's type can't be changed")
        if data.get("follow_up_date") is not None:
            raise invalid("follow_up_date", "A stage entry can't have a follow-up")
    elif data["type"] == "stage":
        raise invalid("type", "Stage entries are written by the app")
    has_link = data.get("contact_id") is not None or data.get("deal_id") is not None
    if not has_link and not old["deleted_contact_name"]:
        raise invalid("contact_id", "An activity needs a contact or a deal")
    _check_activity_links(conn, data)
    data["occurred_at"] = data.get("occurred_at") or old["occurred_at"]
    conn.execute(
        activities.update().where(activities.c.id == activity_id).values(**data, updated_at=now())
    )
    return get_activity(conn, activity_id)


def set_follow_up_done(conn: Connection, activity_id: int, done: bool) -> dict:
    get_activity(conn, activity_id)
    conn.execute(
        activities.update()
        .where(activities.c.id == activity_id)
        .values(follow_up_done=done, updated_at=now())
    )
    return get_activity(conn, activity_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    get_activity(conn, activity_id)
    conn.execute(activities.delete().where(activities.c.id == activity_id))


# ---------- delete check ----------


def delete_check(conn: Connection, kind: str, record_id: int) -> dict:
    if kind == "organization":
        get_organization(conn, record_id)
        links = organization_links(conn, record_id)
        return {"blocked": bool(links["contacts"] or links["deals"]), **links}
    if kind == "contact":
        get_contact(conn, record_id)
        deal_rows = conn.execute(
            select(deals.c.id, deals.c.name)
            .where(deals.c.contact_id == record_id)
            .order_by(deals.c.name)
        )
        n = conn.execute(select(func.count()).where(activities.c.contact_id == record_id)).scalar()
        return {"blocked": False, "deals": _rows(deal_rows), "activity_count": n}
    if kind == "deal":
        get_deal(conn, record_id)
        n = conn.execute(select(func.count()).where(activities.c.deal_id == record_id)).scalar()
        stage_n = conn.execute(
            select(func.count()).where(
                and_(activities.c.deal_id == record_id, activities.c.type == "stage")
            )
        ).scalar()
        return {"blocked": False, "activity_count": n, "stage_entry_count": stage_n}
    if kind == "activity":
        get_activity(conn, record_id)
        return {"blocked": False}
    raise not_found("Kind")
