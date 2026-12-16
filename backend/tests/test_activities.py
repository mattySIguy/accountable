from datetime import date


def test_deal_activity_links_main_contact(client, make):
    org = make.org()
    c = make.contact(org["id"])
    d = make.deal(org["id"], contact_id=c["id"])
    a = make.activity(deal_id=d["id"])
    assert a["contact_id"] == c["id"]
    assert [x["id"] for x in client.get(f"/api/activities?contact_id={c['id']}").json()] == [
        a["id"]
    ]


def _stage_entry(client, make):
    org = make.org()
    d = make.deal(org["id"])
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "qualified"})
    return client.get(f"/api/activities?deal_id={d['id']}").json()[0]


def test_stage_entry_edit_and_delete(client, make):
    e = _stage_entry(client, make)
    r = client.put(f"/api/activities/{e['id']}", json={**e, "description": "Moved after demo"})
    assert r.status_code == 200 and r.json()["description"] == "Moved after demo"
    assert client.delete(f"/api/activities/{e['id']}").status_code == 204


def test_stage_entry_rules(client, make):
    e = _stage_entry(client, make)
    r = client.put(f"/api/activities/{e['id']}", json={**e, "follow_up_date": "2026-12-20"})
    assert r.status_code == 422
    r = client.put(f"/api/activities/{e['id']}", json={**e, "type": "note"})
    assert r.status_code == 422


def test_cannot_create_stage_or_unlinked(client, make):
    org = make.org()
    c = make.contact(org["id"])
    r = client.post(
        "/api/activities", json={"type": "stage", "description": "x", "contact_id": c["id"]}
    )
    assert r.status_code == 422
    r = client.post("/api/activities", json={"type": "note", "description": "x"})
    assert r.status_code == 422
    a = make.activity(contact_id=c["id"])
    r = client.put(f"/api/activities/{a['id']}", json={**a, "type": "stage"})
    assert r.status_code == 422


def test_deleted_contact_activity_still_editable(client, make):
    org = make.org()
    c = make.contact(org["id"])
    a = make.activity(contact_id=c["id"])
    client.delete(f"/api/contacts/{c['id']}")
    a = client.get("/api/activities").json()[0]
    r = client.put(f"/api/activities/{a['id']}", json={**a, "description": "Edited later"})
    assert r.status_code == 200
    assert r.json()["deleted_contact_name"] == "Dana Reyes"


def test_mark_follow_up_done(client, make):
    org = make.org()
    c = make.contact(org["id"])
    a = make.activity(contact_id=c["id"], follow_up_date=date.today().isoformat())
    r = client.post(f"/api/activities/{a['id']}/done", json={"done": True})
    assert r.json()["follow_up_done"] is True


def test_timeline_newest_first(client, make):
    org = make.org()
    c = make.contact(org["id"])
    old = make.activity(contact_id=c["id"], occurred_at="2026-01-01T09:00:00")
    new = make.activity(contact_id=c["id"], occurred_at="2026-06-01T09:00:00")
    mid = make.activity(contact_id=c["id"], occurred_at="2026-03-01T09:00:00")
    ids = [a["id"] for a in client.get(f"/api/activities?contact_id={c['id']}").json()]
    assert ids == [new["id"], mid["id"], old["id"]]
