"""Health and Infrastructure Tests for Phase 1."""
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.config import settings
from app.core.logging import SensitiveDataFilter
import logging


@pytest.mark.asyncio
async def test_root_health_endpoint():
    """Verify that root GET /health returns HTTP 200 with valid schema."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["app_name"] == settings.APP_NAME
        assert data["version"] == "1.0.0"
        assert "environment" in data
        assert "database" in data
        assert "redis" in data
        assert "timestamp" in data
        assert data["database"]["status"] in ["connected", "disconnected"]
        assert data["redis"]["status"] in ["connected", "disconnected"]


@pytest.mark.asyncio
async def test_api_v1_health_endpoint():
    """Verify that GET /api/v1/health returns HTTP 200."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["app_name"] == settings.APP_NAME


@pytest.mark.asyncio
async def test_cors_headers_configured():
    """Verify that CORS middleware responds correctly for allowed origin."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.options(
            "/api/v1/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_logging_security_filter():
    """Verify that sensitive keywords (password, token, secret) are redacted in logs."""
    log_filter = SensitiveDataFilter()
    
    # Test record with password in message
    record = logging.LogRecord(
        name="test",
        level=logging.INFO,
        pathname="test.py",
        lineno=1,
        msg="User login failed with password='super_secret_password'",
        args=(),
        exc_info=None,
    )
    
    assert log_filter.filter(record) is True
    assert "super_secret_password" not in record.msg
    assert "[REDACTED]" in record.msg
