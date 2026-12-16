from sqlalchemy import text

from backend.db import get_engine


def test_blocked_organization_lists_links(client, make):
    org = make.org()
    c = make.contact(org["id"])
    d = make.deal(org["id"])
    r = client.delete(f"/api/organizations/{org['id']}")
    assert r.status_code == 409
    detail = r.json()["detail"]
    assert detail["contacts"] == [{"id": c["id"], "name": c["name"]}]
    assert detail["deals"] == [{"id": d["id"], "name": d["name"]}]
    assert client.get(f"/api/organizations/{org['id']}").status_code == 200


def test_empty_organization_deletes(client, make):
    org = make.org()
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204


def test_contact_delete_keeps_deals_and_activities(client, make):
    org = make.org()
    c = make.contact(org["id"], "Dana Reyes")
    d = make.deal(org["id"], contact_id=c["id"])
    a = make.activity(contact_id=c["id"])
    assert client.delete(f"/api/contacts/{c['id']}").status_code == 204
    assert client.get(f"/api/deals/{d['id']}").json()["contact_id"] is None
    kept = next(x for x in client.get("/api/activities").json() if x["id"] == a["id"])
    assert kept["contact_id"] is None
    assert kept["deleted_contact_name"] == "Dana Reyes"


def test_deal_delete_removes_activities(client, make):
    org = make.org()
    d = make.deal(org["id"])
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "qualified"})
    make.activity(deal_id=d["id"])
    assert len(client.get(f"/api/activities?deal_id={d['id']}").json()) == 2
    client.delete(f"/api/deals/{d['id']}")
    assert client.get("/api/activities").json() == []


def test_activity_delete_only_that_one(client, make):
    org = make.org()
    c = make.contact(org["id"])
    a1 = make.activity(contact_id=c["id"])
    a2 = make.activity(contact_id=c["id"])
    client.delete(f"/api/activities/{a1['id']}")
    assert [a["id"] for a in client.get("/api/activities").json()] == [a2["id"]]


def test_delete_check(client, make):
    org = make.org()
    c = make.contact(org["id"])
    d = make.deal(org["id"], contact_id=c["id"])
    make.activity(contact_id=c["id"])
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "qualified"})
    a = make.activity(deal_id=d["id"])

    r = client.get(f"/api/delete-check/organization/{org['id']}").json()
    assert r["blocked"] and len(r["contacts"]) == 1 and len(r["deals"]) == 1
    r = client.get(f"/api/delete-check/contact/{c['id']}").json()
    assert r["deals"] == [{"id": d["id"], "name": d["name"]}] and r["activity_count"] == 3
    r = client.get(f"/api/delete-check/deal/{d['id']}").json()
    assert r == {"blocked": False, "activity_count": 2, "stage_entry_count": 1}
    assert client.get(f"/api/delete-check/activity/{a['id']}").json() == {"blocked": False}
    assert client.get(f"/api/delete-check/bogus/{a['id']}").status_code == 404


def test_foreign_keys_on(client):
    with get_engine().connect() as conn:
        assert conn.execute(text("PRAGMA foreign_keys")).scalar() == 1
