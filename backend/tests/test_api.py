from fastapi.testclient import TestClient
import app.main as main_module
from app.store import store

client = TestClient(main_module.app)


def test_health_check() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "vibelytics-api"
    assert "seo" in data["engines"]


def test_dashboard_starts_empty_in_api_mode() -> None:
    store._scans.clear()
    store._findings.clear()
    response = client.get("/api/v1/dashboard")
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "api"
    assert data["totalScans"] == 0
    assert data["recentScans"] == []


def test_create_scan_rejects_non_github_repo() -> None:
    response = client.post(
        "/api/v1/scans",
        json={
            "repoUrl": "https://gitlab.com/acme/app",
            "websiteUrl": "https://example.com",
        },
    )
    assert response.status_code == 422


def test_create_scan_allows_website_only(monkeypatch) -> None:
    store._scans.clear()
    store._findings.clear()

    async def noop_audit(*_args, **_kwargs) -> None:
        return None

    monkeypatch.setattr(main_module, "run_live_audit", noop_audit)

    response = client.post(
        "/api/v1/scans",
        json={"websiteUrl": "https://example.com"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["scanId"].startswith("scan-")


def test_create_scan_queues_and_persists_scan(monkeypatch) -> None:
    store._scans.clear()
    store._findings.clear()

    async def noop_audit(*_args, **_kwargs) -> None:
        return None

    monkeypatch.setattr(main_module, "run_live_audit", noop_audit)

    response = client.post(
        "/api/v1/scans",
        json={
            "repoUrl": "https://github.com/acme-labs/pulseboard-saas",
            "websiteUrl": "https://example.com",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "api"
    assert data["scanId"].startswith("scan-")

    detail = client.get(f"/api/v1/scans/{data['scanId']}")
    assert detail.status_code == 200
    detail_data = detail.json()
    assert detail_data["scan"]["projectName"] == "pulseboard-saas"
    assert detail_data["scan"]["source"] == "api"
    engine_ids = [e["id"] for e in detail_data["scan"]["engines"]]
    assert engine_ids == ["ui", "backend", "database", "security", "seo"]
