import pytest
from fastapi.testclient import TestClient

from backend import db
from backend.main import app


@pytest.fixture(autouse=True)
def temp_db(tmp_path, monkeypatch):
    """Every test gets a fresh throwaway database."""
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    db._engine_for.cache_clear()
    yield path
    db._engine_for.cache_clear()


@pytest.fixture
def client():
    # Not used as a context manager, so first-start seeding does not run: tests start empty.
    return TestClient(app)


@pytest.fixture
def make(client):
    class Make:
        def org(self, name="Acme Clinic", **kw):
            r = client.post("/api/organizations", json={"name": name, **kw})
            assert r.status_code == 201, r.text
            return r.json()

        def contact(self, org_id, name="Dana Reyes", **kw):
            r = client.post("/api/contacts", json={"name": name, "organization_id": org_id, **kw})
            assert r.status_code == 201, r.text
            return r.json()

        def deal(self, org_id, name="Power BI rollout", **kw):
            r = client.post(
                "/api/deals",
                json={"name": name, "organization_id": org_id, "value_usd": 10000, **kw},
            )
            assert r.status_code == 201, r.text
            return r.json()

        def activity(self, **kw):
            body = {"type": "call", "description": "Intro call", **kw}
            r = client.post("/api/activities", json=body)
            assert r.status_code == 201, r.text
            return r.json()

    return Make()
