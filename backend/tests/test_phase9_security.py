"""Production Security, Configuration Hardening & Reliability Tests (Phase 9)."""
import os
import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from starlette.exceptions import HTTPException

from app.main import app
from app.core.config import Settings, settings
from app.core.startup import validate_environment, ConfigurationError
from app.core.logging import redact_sensitive_text, SensitiveDataFilter
from app.core.rate_limit import check_rate_limit


@pytest.mark.asyncio
async def test_production_config_rejects_missing_secret_key(monkeypatch):
    """Verify production fails fast if SECRET_KEY is default or missing."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "DEBUG", False)
    monkeypatch.setattr(settings, "ENCRYPTION_KEY", "valid_prod_encryption_key_32bytes!")

    # 1. Missing SECRET_KEY
    monkeypatch.setattr(settings, "SECRET_KEY", "")
    with pytest.raises(ConfigurationError) as exc:
        validate_environment()
    assert "SECRET_KEY is not configured" in str(exc.value)

    # 2. Insecure default dev SECRET_KEY in prod
    monkeypatch.setattr(settings, "SECRET_KEY", "dev_secret_key_change_in_production_87364823467")
    with pytest.raises(ConfigurationError) as exc:
        validate_environment()
    assert "Insecure or default SECRET_KEY" in str(exc.value)


@pytest.mark.asyncio
async def test_production_config_rejects_missing_encryption_key(monkeypatch):
    """Verify production fails fast if ENCRYPTION_KEY is default or missing."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "DEBUG", False)
    monkeypatch.setattr(settings, "SECRET_KEY", "valid_prod_secret_key_at_least_32_characters_long!")

    # 1. Missing ENCRYPTION_KEY
    monkeypatch.setattr(settings, "ENCRYPTION_KEY", "")
    with pytest.raises(ConfigurationError) as exc:
        validate_environment()
    assert "ENCRYPTION_KEY is not configured" in str(exc.value)

    # 2. Insecure default dev ENCRYPTION_KEY in prod
    monkeypatch.setattr(settings, "ENCRYPTION_KEY", "dev_encryption_key_change_in_prod_32chars==")
    with pytest.raises(ConfigurationError) as exc:
        validate_environment()
    assert "Insecure or default ENCRYPTION_KEY" in str(exc.value)


@pytest.mark.asyncio
async def test_production_config_rejects_insecure_debug(monkeypatch):
    """Verify production mode rejects DEBUG=True."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "SECRET_KEY", "valid_prod_secret_key_at_least_32_characters_long!")
    monkeypatch.setattr(settings, "ENCRYPTION_KEY", "valid_prod_encryption_key_32bytes!")
    monkeypatch.setattr(settings, "DEBUG", True)

    with pytest.raises(ConfigurationError) as exc:
        validate_environment()
    assert "DEBUG mode must not be enabled in production" in str(exc.value)


@pytest.mark.asyncio
async def test_cors_wildcard_rejected_with_credentials(monkeypatch):
    """Verify CORS wildcard '*' is rejected when credentials are enabled."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "CORS_ORIGINS", ["*"])
    monkeypatch.setattr(settings, "CORS_ALLOW_CREDENTIALS", True)

    with pytest.raises(ConfigurationError) as exc:
        validate_environment()
    assert "CORS cannot allow wildcard" in str(exc.value)


@pytest.mark.asyncio
async def test_security_headers_present_in_responses():
    """Verify standard security headers are attached to all HTTP responses."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/v1/health")
        assert res.status_code == 200
        assert res.headers.get("X-Content-Type-Options") == "nosniff"
        assert res.headers.get("X-Frame-Options") == "DENY"
        assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
        assert "geolocation=()" in res.headers.get("Permissions-Policy", "")
        assert "default-src 'self'" in res.headers.get("Content-Security-Policy", "")


@pytest.mark.asyncio
async def test_request_id_generated_and_propagated():
    """Verify Request ID correlation header is generated and propagated."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Automatic generation
        res1 = await ac.get("/api/v1/health")
        req_id1 = res1.headers.get("X-Request-ID")
        assert req_id1 is not None
        assert req_id1.startswith("cf_")
        assert res1.headers.get("X-Response-Time-MS") is not None

        # 2. Client-supplied valid ID
        custom_id = "trace-req-client-9988"
        res2 = await ac.get("/api/v1/health", headers={"X-Request-ID": custom_id})
        assert res2.headers.get("X-Request-ID") == custom_id

        # 3. Client-supplied unsafe ID (sanitized/replaced)
        unsafe_id = "<script>alert(1)</script>" + "x" * 100
        res3 = await ac.get("/api/v1/health", headers={"X-Request-ID": unsafe_id})
        sanitized_id = res3.headers.get("X-Request-ID")
        assert sanitized_id != unsafe_id
        assert sanitized_id.startswith("cf_")


@pytest.mark.asyncio
async def test_validation_errors_structured_and_safe():
    """Verify that validation errors return standard structured format without internals."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Malformed payload to register
        res = await ac.post("/api/v1/auth/register", json={"email": "not-an-email", "password": "123"})
        assert res.status_code == 422
        data = res.json()
        assert "detail" in data
        assert "error" in data
        assert data["error"]["code"] == "VALIDATION_ERROR"
        assert data["error"]["request_id"] is not None
        assert isinstance(data["error"]["details"], list)
        # Ensure no sensitive database or path details are present
        res_text = res.text
        assert "postgresql://" not in res_text
        assert "Traceback" not in res_text


@pytest.mark.asyncio
async def test_sensitive_data_logging_redaction():
    """Verify passwords, JWT tokens, and SMTP credentials are never printed in logs."""
    test_samples = [
        ('password="SuperSecretPassword123!"', 'password="[REDACTED]"'),
        ('secret="my_private_secret_key"', 'secret="[REDACTED]"'),
        ('token="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xyz"', 'token="[REDACTED]"'),
        ('Authorization: Bearer eyJhbGciOiJIUzI1NiI.abc', 'Authorization: [REDACTED]'),
        ('encrypted_secret="cipher_data_bytes_123"', 'encrypted_secret="[REDACTED]"'),
        ('smtp_password="mailpit_secret_password"', 'smtp_password="[REDACTED]"'),
        ('verification_token_hash="f5a7b8c9d0e1f2..."', 'verification_token_hash="[REDACTED]"'),
    ]

    for raw, expected in test_samples:
        redacted = redact_sensitive_text(raw)
        assert "[REDACTED]" in redacted
        assert "SuperSecretPassword123!" not in redacted
        assert "mailpit_secret_password" not in redacted
        assert "my_private_secret_key" not in redacted


@pytest.mark.asyncio
async def test_rate_limiting_enforcement_and_retry_after_header():
    """Verify rate limiter triggers HTTP 429 and provides Retry-After header."""
    from starlette.requests import Request

    class DummyRequest:
        def __init__(self):
            self.client = type("Client", (), {"host": "192.168.1.100"})()
            self.headers = {}

    req = DummyRequest()
    # Trigger rate limit exceeding
    with pytest.raises(HTTPException) as exc_info:
        for _ in range(5):
            await check_rate_limit(
                req,
                max_requests=2,
                window_seconds=30,
                action_key="unit_test_action",
                force_in_tests=True,
            )

    assert exc_info.value.status_code == 429
    assert "Retry-After" in exc_info.value.headers
    assert exc_info.value.headers["Retry-After"] == "30"
    assert "Too many requests" in exc_info.value.detail
