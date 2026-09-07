"""Production Deployment, Infrastructure & CI/CD Sanity Tests (Phase 10)."""
import pytest
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.core.config import Settings, settings


@pytest.mark.asyncio
async def test_cors_configuration_parsing_and_security():
    """Verify CORS origins string is parsed correctly and safely."""
    parsed = Settings.assemble_cors_origins("https://certificates.example.com, https://admin.example.com")
    assert isinstance(parsed, list)
    assert len(parsed) == 2
    assert "https://certificates.example.com" in parsed
    assert "https://admin.example.com" in parsed


@pytest.mark.asyncio
async def test_production_limits_and_pool_settings_defined():
    """Verify production limits, pool size, and timeout configurations are active."""
    assert settings.PAGE_SIZE_MAX == 100
    assert settings.MAX_DATASET_ROWS >= 10000
    assert settings.MAX_EXPORT_ROWS >= 10000
    assert settings.DB_POOL_SIZE >= 10
    assert settings.DB_POOL_TIMEOUT >= 10.0
    assert settings.AUDIT_LOG_RETENTION_DAYS >= 30


@pytest.mark.asyncio
async def test_liveness_and_readiness_probes_conform_to_spec():
    """Verify liveness and readiness probes match container healthcheck contracts."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Liveness
        live_res = await ac.get("/api/v1/health/live")
        assert live_res.status_code == 200
        assert live_res.json()["status"] == "alive"

        # Readiness
        ready_res = await ac.get("/api/v1/health/ready")
        assert ready_res.status_code == 200
        ready_data = ready_res.json()
        assert ready_data["status"] == "ready"
        assert ready_data["database"]["status"] == "connected"
        assert ready_data["storage"]["status"] == "ready"


@pytest.mark.asyncio
async def test_docker_health_endpoint_available_at_root():
    """Verify /health alias is reachable for container healthchecks and reverse proxy."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_security_headers_and_request_id_present_on_all_responses():
    """Verify security headers and tracing correlation IDs are active across all endpoints."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/v1/health")
        assert res.status_code == 200
        assert res.headers.get("X-Content-Type-Options") == "nosniff"
        assert res.headers.get("X-Frame-Options") == "DENY"
        assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
        assert res.headers.get("X-Request-ID") is not None
        assert res.headers.get("X-Response-Time-MS") is not None
