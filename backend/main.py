from collections.abc import Iterator
from contextlib import asynccontextmanager
from datetime import date
from typing import Annotated

from fastapi import Body, Depends, FastAPI, Response
from sqlalchemy import Connection

from backend import repo
from backend.db import get_engine
from backend.schemas import ActivityIn, ContactIn, DealIn, MoveIn, OrganizationIn, Status


@asynccontextmanager
async def lifespan(_app: FastAPI):
    from backend.seed import seed_if_first_start

    seed_if_first_start(get_engine())
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)


def db() -> Iterator[Connection]:
    with get_engine().begin() as conn:
        yield conn


Conn = Annotated[Connection, Depends(db)]


def today() -> date:
    return date.today()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


# organizations
@app.get("/api/organizations")
def list_organizations(conn: Conn):
    return repo.list_organizations(conn)


@app.post("/api/organizations", status_code=201)
def create_organization(body: OrganizationIn, conn: Conn):
    return repo.create_organization(conn, body.model_dump())


@app.get("/api/organizations/{org_id}")
def get_organization(org_id: int, conn: Conn):
    return repo.get_organization(conn, org_id)


@app.put("/api/organizations/{org_id}")
def update_organization(org_id: int, body: OrganizationIn, conn: Conn):
    return repo.update_organization(conn, org_id, body.model_dump())


@app.delete("/api/organizations/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Conn):
    repo.delete_organization(conn, org_id)
    return Response(status_code=204)


# contacts
@app.get("/api/contacts")
def list_contacts(conn: Conn, status: Status | None = None, organization_id: int | None = None):
    return repo.list_contacts(conn, status, organization_id)


@app.post("/api/contacts", status_code=201)
def create_contact(body: ContactIn, conn: Conn):
    return repo.create_contact(conn, body.model_dump())


@app.get("/api/contacts/{contact_id}")
def get_contact(contact_id: int, conn: Conn):
    return repo.get_contact(conn, contact_id)


@app.put("/api/contacts/{contact_id}")
def update_contact(contact_id: int, body: ContactIn, conn: Conn):
    return repo.update_contact(conn, contact_id, body.model_dump())


@app.delete("/api/contacts/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn):
    repo.delete_contact(conn, contact_id)
    return Response(status_code=204)


# deals
@app.get("/api/deals")
def list_deals(conn: Conn, organization_id: int | None = None, contact_id: int | None = None):
    return repo.list_deals(conn, organization_id, contact_id)


@app.post("/api/deals", status_code=201)
def create_deal(body: DealIn, conn: Conn):
    return repo.create_deal(conn, body.model_dump(), today())


@app.get("/api/deals/{deal_id}")
def get_deal(deal_id: int, conn: Conn):
    return repo.get_deal(conn, deal_id)


@app.put("/api/deals/{deal_id}")
def update_deal(deal_id: int, body: DealIn, conn: Conn):
    return repo.update_deal(conn, deal_id, body.model_dump(), today())


@app.post("/api/deals/{deal_id}/move")
def move_deal(deal_id: int, body: MoveIn, conn: Conn):
    return repo.move_deal(conn, deal_id, body.stage, body.before_id, body.after_id, today())


@app.delete("/api/deals/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn):
    repo.delete_deal(conn, deal_id)
    return Response(status_code=204)


# activities
@app.get("/api/activities")
def list_activities(conn: Conn, contact_id: int | None = None, deal_id: int | None = None):
    return repo.list_activities(conn, contact_id, deal_id)


@app.post("/api/activities", status_code=201)
def create_activity(body: ActivityIn, conn: Conn):
    return repo.create_activity(conn, body.model_dump())


@app.put("/api/activities/{activity_id}")
def update_activity(activity_id: int, body: ActivityIn, conn: Conn):
    return repo.update_activity(conn, activity_id, body.model_dump())


@app.post("/api/activities/{activity_id}/done")
def mark_done(activity_id: int, conn: Conn, done: Annotated[bool, Body(embed=True)] = True):
    return repo.set_follow_up_done(conn, activity_id, done)


@app.delete("/api/activities/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn):
    repo.delete_activity(conn, activity_id)
    return Response(status_code=204)


# delete check
@app.get("/api/delete-check/{kind}/{record_id}")
def delete_check(kind: str, record_id: int, conn: Conn):
    return repo.delete_check(conn, kind, record_id)


@app.get("/api/dashboard")
def dashboard(conn: Conn):
    from backend.dashboard import build_dashboard

    return build_dashboard(conn, today())
