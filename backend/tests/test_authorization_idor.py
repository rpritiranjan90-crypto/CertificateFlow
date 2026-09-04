"""Multi-Tenant Isolation & IDOR/BOLA Authorization Tests."""
import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_cross_user_project_isolation_idor_protection():
    """Verify that User B cannot read, modify, or delete User A's project."""
    transport = ASGITransport(app=app)

    email_a = f"user_a_{uuid.uuid4().hex[:8]}@example.com"
    email_b = f"user_b_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Register User A
        res_a = await client.post(
            "/api/v1/auth/register",
            json={"email": email_a, "password": "Password123!", "full_name": "User Alpha"},
        )
        token_a = res_a.json()["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        # 2. Register User B
        res_b = await client.post(
            "/api/v1/auth/register",
            json={"email": email_b, "password": "Password123!", "full_name": "User Beta"},
        )
        token_b = res_b.json()["access_token"]
        headers_b = {"Authorization": f"Bearer {token_b}"}

        # 3. User A creates a private project
        create_res = await client.post(
            "/api/v1/projects",
            headers=headers_a,
            json={"name": "Alpha Confidential Certificates", "description": "Top secret"},
        )
        project_a_id = create_res.json()["id"]

        # 4. User B attempts to read User A's project (IDOR read attempt)
        read_attempt = await client.get(f"/api/v1/projects/{project_a_id}", headers=headers_b)
        assert read_attempt.status_code == 404
        assert "not found" in read_attempt.json()["detail"].lower()
        # Verify no confidential details leaked
        assert "Alpha Confidential Certificates" not in read_attempt.text

        # 5. User B attempts to update User A's project (IDOR update attempt)
        update_attempt = await client.patch(
            f"/api/v1/projects/{project_a_id}",
            headers=headers_b,
            json={"name": "Hacked by User B"},
        )
        assert update_attempt.status_code == 404

        # 6. User B attempts to delete User A's project (IDOR delete attempt)
        delete_attempt = await client.delete(
            f"/api/v1/projects/{project_a_id}",
            headers=headers_b,
        )
        assert delete_attempt.status_code == 404

        # 7. Verify User A's project remains untouched
        verify_a = await client.get(f"/api/v1/projects/{project_a_id}", headers=headers_a)
        assert verify_a.status_code == 200
        assert verify_a.json()["name"] == "Alpha Confidential Certificates"

        # 8. Verify User B's project list does not contain Project A
        list_b = await client.get("/api/v1/projects", headers=headers_b)
        assert list_b.status_code == 200
        assert list_b.json()["total"] == 0
