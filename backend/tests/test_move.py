from datetime import date


def _column(client, stage):
    return [
        d["id"]
        for d in sorted(
            (d for d in client.get("/api/deals").json() if d["stage"] == stage),
            key=lambda d: d["position"],
        )
    ]


def test_move_across_columns(client, make):
    org = make.org()
    a = make.deal(org["id"], "A", stage="qualified")
    b = make.deal(org["id"], "B", stage="qualified")  # top, so order is B, A
    d = make.deal(org["id"], "D")
    r = client.post(
        f"/api/deals/{d['id']}/move",
        json={"stage": "qualified", "before_id": b["id"], "after_id": a["id"]},
    )
    assert r.status_code == 200
    assert r.json()["stage"] == "qualified" and r.json()["probability"] == 20
    assert _column(client, "qualified") == [b["id"], d["id"], a["id"]]
    entries = [
        x for x in client.get(f"/api/activities?deal_id={d['id']}").json() if x["type"] == "stage"
    ]
    assert len(entries) == 1 and entries[0]["description"] == "Moved from New to Qualified"


def test_move_within_column(client, make):
    org = make.org()
    a = make.deal(org["id"], "A")
    b = make.deal(org["id"], "B")
    c = make.deal(org["id"], "C")  # order C, B, A
    client.post(f"/api/deals/{c['id']}/move", json={"stage": "new", "before_id": a["id"]})
    assert _column(client, "new") == [b["id"], a["id"], c["id"]]
    assert client.get(f"/api/activities?deal_id={c['id']}").json() == []
    assert client.get(f"/api/deals/{c['id']}").json()["probability"] == 5


def test_move_to_top_and_empty(client, make):
    org = make.org()
    a = make.deal(org["id"], "A")
    b = make.deal(org["id"], "B")  # B, A
    client.post(f"/api/deals/{a['id']}/move", json={"stage": "new", "after_id": b["id"]})
    assert _column(client, "new") == [a["id"], b["id"]]
    client.post(f"/api/deals/{a['id']}/move", json={"stage": "proposal"})
    assert _column(client, "proposal") == [a["id"]]


def test_move_to_won_sets_close_date(client, make):
    org = make.org()
    d = make.deal(org["id"], close_date="2027-03-01")
    r = client.post(f"/api/deals/{d['id']}/move", json={"stage": "won"})
    assert r.json()["close_date"] == date.today().isoformat()
    assert r.json()["probability"] == 100


def test_order_survives_fresh_read_and_renumbering(client, make):
    org = make.org()
    a = make.deal(org["id"], "A")
    b = make.deal(org["id"], "B")  # B, A
    others = [make.deal(org["id"], f"X{i}", stage="qualified") for i in range(60)]
    # Drop each one between B and the card after it, many times, forcing the gap to shrink to nothing.
    last = a["id"]
    for o in others:
        r = client.post(
            f"/api/deals/{o['id']}/move",
            json={"stage": "new", "before_id": b["id"], "after_id": last},
        )
        assert r.status_code == 200
        last = o["id"]
    expected = [b["id"]] + [o["id"] for o in reversed(others)] + [a["id"]]
    assert _column(client, "new") == expected


def test_bad_neighbour_refused(client, make):
    org = make.org()
    a = make.deal(org["id"], "A", stage="qualified")
    d = make.deal(org["id"], "D")
    r = client.post(f"/api/deals/{d['id']}/move", json={"stage": "proposal", "before_id": a["id"]})
    assert r.status_code == 422
