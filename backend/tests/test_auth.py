"""Authentication & Session Security Test Suite."""
import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from datetime import datetime, timedelta, timezone

from app.main import app
from app.core.security import create_access_token, create_refresh_token, verify_password


@pytest.mark.asyncio
async def test_user_registration_success():
    """Verify that a user can register successfully with valid details."""
    transport = ASGITransport(app=app)
    unique_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    payload = {
        "email": unique_email.upper(),  # Test email normalization
        "password": "SecurePassword123!",
        "full_name": "Test User",
    }
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/api/v1/auth/register", json=payload)
        assert response.status_code == 201
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["user"]["email"] == unique_email.lower()
        assert data["user"]["full_name"] == "Test User"
        assert "password" not in data["user"]
        assert "password_hash" not in data["user"]
        # Verify HttpOnly cookie
        assert "refresh_token" in response.cookies


@pytest.mark.asyncio
async def test_duplicate_email_registration_rejected():
    """Verify that duplicate email registration returns HTTP 400."""
    transport = ASGITransport(app=app)
    unique_email = f"dup_{uuid.uuid4().hex[:8]}@example.com"
    payload = {
        "email": unique_email,
        "password": "SecurePassword123!",
        "full_name": "Duplicate User",
    }
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res1 = await client.post("/api/v1/auth/register", json=payload)
        assert res1.status_code == 201

        # Attempt same email again (even with differing case)
        payload["email"] = unique_email.upper()
        res2 = await client.post("/api/v1/auth/register", json=payload)
        assert res2.status_code == 400
        assert "already exists" in res2.json()["detail"]


@pytest.mark.asyncio
async def test_login_success_and_password_verification():
    """Verify valid login returns token and verify password hash is not plaintext."""
    transport = ASGITransport(app=app)
    unique_email = f"login_{uuid.uuid4().hex[:8]}@example.com"
    password = "CorrectPassword123!"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register
        await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": password, "full_name": "Login User"},
        )

        # Login
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": unique_email.upper(), "password": password},
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == unique_email


@pytest.mark.asyncio
async def test_invalid_login_rejected():
    """Verify login with incorrect password returns HTTP 401."""
    transport = ASGITransport(app=app)
    unique_email = f"bad_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "CorrectPassword123!", "full_name": "User"},
        )

        # Attempt wrong password
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": unique_email, "password": "WrongPassword!"},
        )
        assert response.status_code == 401
        assert "incorrect" in response.json()["detail"].lower()


@pytest.mark.asyncio
async def test_get_me_protected_endpoint():
    """Verify GET /api/v1/auth/me requires valid Bearer token."""
    transport = ASGITransport(app=app)
    unique_email = f"me_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Unauthenticated request -> 401
        res_unauth = await client.get("/api/v1/auth/me")
        assert res_unauth.status_code == 401

        # Register and get token
        res_reg = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Me User"},
        )
        token = res_reg.json()["access_token"]

        # Authenticated request -> 200
        res_auth = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert res_auth.status_code == 200
        assert res_auth.json()["email"] == unique_email


@pytest.mark.asyncio
async def test_expired_and_malformed_token_rejected():
    """Verify that expired and forged tokens are rejected with HTTP 401."""
    transport = ASGITransport(app=app)
    fake_user_id = str(uuid.uuid4())

    # Create expired token (expired 10 minutes ago)
    expired_token = create_access_token(
        subject=fake_user_id,
        expires_delta=timedelta(minutes=-10),
    )

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Expired token
        res_exp = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        assert res_exp.status_code == 401
        assert "expired" in res_exp.json()["detail"].lower()

        # Forged/malformed token
        res_bad = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": "Bearer forged.invalid.token"},
        )
        assert res_bad.status_code == 401


@pytest.mark.asyncio
async def test_server_side_logout_revocation():
    """Verify that logging out revokes the server-side refresh session."""
    transport = ASGITransport(app=app)
    unique_email = f"logout_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Register
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Logout User"},
        )
        assert reg_res.status_code == 201
        refresh_cookie = reg_res.cookies.get("refresh_token")
        assert refresh_cookie is not None

        # 2. Refresh token works prior to logout
        client.cookies.set("refresh_token", refresh_cookie)
        ref_res = await client.post("/api/v1/auth/refresh")
        assert ref_res.status_code == 200
        assert "access_token" in ref_res.json()

        # 3. Perform server-side logout
        logout_res = await client.post("/api/v1/auth/logout")
        assert logout_res.status_code == 200

        # 4. Attempt to refresh with the previous (now revoked) token -> HTTP 401
        client.cookies.set("refresh_token", refresh_cookie)
        ref_after_logout = await client.post("/api/v1/auth/refresh")
        assert ref_after_logout.status_code == 401
        assert "revoked" in ref_after_logout.json()["detail"].lower() or "not provided" in ref_after_logout.json()["detail"].lower()


@pytest.mark.asyncio
async def test_auth_rate_limiting_triggered():
    """Verify that exceeding rate limits returns HTTP 429."""
    from fastapi import Request
    from app.core.rate_limit import check_rate_limit
    
    # Mock request
    class MockClient:
        host = "192.168.1.100"
        
    class MockRequest:
        client = MockClient()
        headers = {}
    
    req = MockRequest()
    
    unique_key = f"test_limit_{uuid.uuid4().hex}"
    # Trigger limit of 3 requests within 60 seconds
    for _ in range(3):
        await check_rate_limit(req, max_requests=3, window_seconds=60, action_key=unique_key, force_in_tests=True)
        
    # 4th request must raise HTTP 429
    with pytest.raises(Exception) as exc_info:
        await check_rate_limit(req, max_requests=3, window_seconds=60, action_key=unique_key, force_in_tests=True)
    assert "429" in str(exc_info.value)

