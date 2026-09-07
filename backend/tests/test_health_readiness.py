"""Health, Liveness & Readiness Tests (Phase 9)."""
import pytest
from httpx import AsyncClient, ASGITransport

from app.main import app
import app.api.v1.health as health_module


@pytest.mark.asyncio
async def test_liveness_probe_returns_200():
    """Verify liveness probe returns 200 OK and alive status."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/v1/health/live")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "alive"
        assert "timestamp" in data


@pytest.mark.asyncio
async def test_readiness_probe_returns_200_when_healthy():
    """Verify readiness probe verifies database and storage readiness."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/v1/health/ready")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "ready"
        assert data["database"]["status"] == "connected"
        assert data["storage"]["status"] == "ready"
        assert "timestamp" in data


@pytest.mark.asyncio
async def test_readiness_probe_returns_503_when_database_fails(monkeypatch):
    """Verify readiness probe returns 503 Service Unavailable when DB is disconnected."""
    async def mock_disconnected_db():
        return {
            "status": "disconnected",
            "error": "Database unavailable or connection refused",
        }

    monkeypatch.setattr(health_module, "check_database_connection", mock_disconnected_db)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/v1/health/ready")
        assert res.status_code == 503
        data = res.json()
        assert data["status"] == "not_ready"
        assert data["database"]["status"] == "disconnected"
        # Verify no database host, credentials or SQL strings leaked
        assert "postgresql://" not in res.text
        assert "postgres:postgres" not in res.text


@pytest.mark.asyncio
async def test_root_health_and_v1_health_parity():
    """Verify root /health and /api/v1/health return consistent operational state."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res_root = await ac.get("/health")
        res_v1 = await ac.get("/api/v1/health")

        assert res_root.status_code == 200
        assert res_v1.status_code == 200
        assert res_root.json()["status"] == "ok"
        assert res_v1.json()["status"] == "ok"
