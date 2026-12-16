import pytest

from backend import config


def test_crud_organization(client, make):
    org = make.org(website="acme.test")
    assert client.get(f"/api/organizations/{org['id']}").json()["website"] == "acme.test"
    r = client.put(
        f"/api/organizations/{org['id']}", json={"name": "Acme Health", "industry": "Healthcare"}
    )
    assert r.json()["name"] == "Acme Health"
    assert [o["name"] for o in client.get("/api/organizations").json()] == ["Acme Health"]
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404


def test_crud_contact(client, make):
    org = make.org()
    c = make.contact(org["id"], email="dana@acme.test")
    assert c["organization_name"] == "Acme Clinic" and c["status"] == "lead"
    r = client.put(f"/api/contacts/{c['id']}", json={**c, "status": "customer"})
    assert r.json()["status"] == "customer"
    assert client.delete(f"/api/contacts/{c['id']}").status_code == 204
    assert client.get("/api/contacts").json() == []


def test_crud_deal(client, make):
    org = make.org()
    d = make.deal(org["id"])
    assert d["stage"] == "new" and d["probability"] == 5
    r = client.put(f"/api/deals/{d['id']}", json={**d, "value_usd": 20000, "probability": 12})
    assert r.json()["value_usd"] == 20000 and r.json()["probability"] == 12
    assert client.delete(f"/api/deals/{d['id']}").status_code == 204
    assert client.get("/api/deals").json() == []


def test_crud_activity(client, make):
    org = make.org()
    c = make.contact(org["id"])
    a = make.activity(contact_id=c["id"])
    r = client.put(f"/api/activities/{a['id']}", json={**a, "description": "Second call"})
    assert r.json()["description"] == "Second call"
    assert client.delete(f"/api/activities/{a['id']}").status_code == 204


def test_missing_name_is_named(client):
    r = client.post("/api/organizations", json={"name": "  "})
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"][-1] == "name"


@pytest.mark.parametrize("path", ["/api/contacts", "/api/deals"])
def test_organization_required(client, path):
    r = client.post(path, json={"name": "No org"})
    assert r.status_code == 422
    assert "organization_id" in [e["loc"][-1] for e in r.json()["detail"]]


def test_status_filter(client, make):
    org = make.org()
    make.contact(org["id"], "A", status="lead")
    make.contact(org["id"], "B", status="customer")
    names = [c["name"] for c in client.get("/api/contacts?status=customer").json()]
    assert names == ["B"]


def test_main_contact_from_other_org_refused(client, make):
    a, b = make.org("A"), make.org("B")
    c = make.contact(b["id"])
    r = client.post(
        "/api/deals", json={"name": "X", "organization_id": a["id"], "contact_id": c["id"]}
    )
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"][-1] == "contact_id"


def test_contact_company_change_clears_main_contact(client, make):
    a, b = make.org("A"), make.org("B")
    c = make.contact(a["id"])
    d = make.deal(a["id"], contact_id=c["id"])
    act = make.activity(contact_id=c["id"], deal_id=d["id"])
    r = client.put(f"/api/contacts/{c['id']}", json={**c, "organization_id": b["id"]})
    assert r.status_code == 200
    assert client.get(f"/api/deals/{d['id']}").json()["contact_id"] is None
    kept = client.get(f"/api/activities?contact_id={c['id']}").json()
    assert [x["id"] for x in kept] == [act["id"]]
    assert kept[0]["deal_id"] == d["id"]


def test_stage_change_through_put(client, make):
    org = make.org()
    other = make.deal(org["id"], "Already in proposal", stage="proposal")
    d = make.deal(org["id"], probability=50)
    r = client.put(f"/api/deals/{d['id']}", json={**d, "stage": "proposal"})
    body = r.json()
    assert body["stage"] == "proposal" and body["probability"] == 40
    assert body["position"] < client.get(f"/api/deals/{other['id']}").json()["position"]
    entries = [
        a for a in client.get(f"/api/activities?deal_id={d['id']}").json() if a["type"] == "stage"
    ]
    assert [e["description"] for e in entries] == ["Moved from New to Proposal"]

    r = client.put(f"/api/deals/{d['id']}", json={**body, "stage": "won"})
    from datetime import date

    assert r.json()["close_date"] == date.today().isoformat()


def test_refuses_default_db_in_test_mode(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_DB")
    with pytest.raises(SystemExit):
        config.db_path()
    monkeypatch.setenv("ACCOUNTABLE_DB", str(config.DEFAULT_DB))
    with pytest.raises(SystemExit):
        config.db_path()
