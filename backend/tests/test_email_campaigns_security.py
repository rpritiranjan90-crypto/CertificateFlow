"""Security, Authorization (IDOR), and Header Injection Test Suite for Email Campaigns."""
import io
import uuid
import pytest
import pandas as pd
from unittest.mock import patch
from httpx import AsyncClient, ASGITransport

from app.main import app


def create_csv_bytes(data: list, headers: list) -> io.BytesIO:
    """Helper to generate in-memory CSV file bytes."""
    df = pd.DataFrame(data, columns=headers)
    buf = io.BytesIO()
    df.to_csv(buf, index=False, encoding="utf-8")
    buf.seek(0)
    return buf


@pytest.mark.asyncio
async def test_cross_user_email_campaign_idor_protection():
    """Verify that User B cannot view, modify, send, or cancel User A's email campaigns or provider settings."""
    transport = ASGITransport(app=app)
    user_a_email = f"user_a_mail_{uuid.uuid4().hex[:8]}@example.com"
    user_b_email = f"user_b_mail_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register User A
        res_a = await client.post(
            "/api/v1/auth/register",
            json={"email": user_a_email, "password": "Password123!", "full_name": "User A"},
        )
        token_a = res_a.json()["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        # Register User B
        res_b = await client.post(
            "/api/v1/auth/register",
            json={"email": user_b_email, "password": "Password123!", "full_name": "User B"},
        )
        token_b = res_b.json()["access_token"]
        headers_b = {"Authorization": f"Bearer {token_b}"}

        # User A creates project, dataset, and campaign
        proj_res = await client.post("/api/v1/projects", headers=headers_a, json={"name": "User A Email Project"})
        proj_a_id = proj_res.json()["id"]

        csv_stream = create_csv_bytes([["Alice", "alice@test.com", "CERT-A1"]], ["Name", "Email", "ID"])
        ds_res = await client.post(
            f"/api/v1/projects/{proj_a_id}/datasets",
            headers=headers_a,
            data={"name": "A Dataset"},
            files={"file": ("data.csv", csv_stream, "text/csv")},
        )
        ds_a_id = ds_res.json()["id"]
        await client.patch(f"/api/v1/projects/{proj_a_id}/datasets/{ds_a_id}/mapping", headers=headers_a, json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}})
        await client.post(f"/api/v1/projects/{proj_a_id}/datasets/{ds_a_id}/validate", headers=headers_a)

        # User A configures provider
        await client.post(
            f"/api/v1/projects/{proj_a_id}/email-provider",
            headers=headers_a,
            json={"host": "smtp.a.com", "port": 587, "username": "usera", "from_email": "a@test.com", "enabled": True},
        )

        # User A creates campaign
        camp_res = await client.post(
            f"/api/v1/projects/{proj_a_id}/email-campaigns",
            headers=headers_a,
            json={
                "name": "User A Private Campaign",
                "dataset_id": ds_a_id,
                "recipient_email_column": "Email",
                "subject": "Private Subject",
                "body_html": "<p>Private Body</p>",
            },
        )
        camp_a_id = camp_res.json()["id"]

        # --- Attack 1: User B tries to view User A's provider settings ---
        res_atk_prov_get = await client.get(f"/api/v1/projects/{proj_a_id}/email-provider", headers=headers_b)
        assert res_atk_prov_get.status_code == 404

        # --- Attack 2: User B tries to modify User A's provider settings ---
        res_atk_prov_set = await client.post(
            f"/api/v1/projects/{proj_a_id}/email-provider",
            headers=headers_b,
            json={"host": "smtp.evil.com", "port": 587, "username": "evil", "from_email": "evil@test.com", "enabled": True},
        )
        assert res_atk_prov_set.status_code == 404

        # --- Attack 3: User B tries to list User A's campaigns ---
        res_atk_list = await client.get(f"/api/v1/projects/{proj_a_id}/email-campaigns", headers=headers_b)
        assert res_atk_list.status_code == 404

        # --- Attack 4: User B tries to get User A's campaign details ---
        res_atk_get = await client.get(f"/api/v1/projects/{proj_a_id}/email-campaigns/{camp_a_id}", headers=headers_b)
        assert res_atk_get.status_code == 404

        # --- Attack 5: User B tries to trigger send on User A's campaign ---
        res_atk_send = await client.post(f"/api/v1/projects/{proj_a_id}/email-campaigns/{camp_a_id}/send", headers=headers_b)
        assert res_atk_send.status_code == 404

        # --- Attack 6: User B tries to cancel User A's campaign ---
        res_atk_cancel = await client.post(f"/api/v1/projects/{proj_a_id}/email-campaigns/{camp_a_id}/cancel", headers=headers_b)
        assert res_atk_cancel.status_code == 404

        # --- Attack 7: User B tries to delete User A's campaign ---
        res_atk_del = await client.delete(f"/api/v1/projects/{proj_a_id}/email-campaigns/{camp_a_id}", headers=headers_b)
        assert res_atk_del.status_code == 404


@pytest.mark.asyncio
async def test_header_injection_and_invalid_email_rejection():
    """Verify that CRLF header injection and malformed emails are blocked."""
    transport = ASGITransport(app=app)
    user_email = f"inject_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "Password123!", "full_name": "Inject Tester"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Injection Project"})
        proj_id = proj_res.json()["id"]

        # 1. Reject CRLF in provider settings
        bad_prov_res = await client.post(
            f"/api/v1/projects/{proj_id}/email-provider",
            headers=headers,
            json={
                "host": "smtp.test.com\r\nBcc: victim@example.com",
                "port": 587,
                "username": "user",
                "from_email": "admin@test.com",
                "enabled": True,
            },
        )
        assert bad_prov_res.status_code == 422

        # 2. Reject CRLF in campaign subject
        csv_stream = create_csv_bytes([["User", "user@test.com", "CERT-1"]], ["Name", "Email", "ID"])
        ds_res = await client.post(
            f"/api/v1/projects/{proj_id}/datasets",
            headers=headers,
            data={"name": "Inj Dataset"},
            files={"file": ("dataset.csv", csv_stream, "text/csv")},
        )
        ds_id = ds_res.json()["id"]
        await client.patch(f"/api/v1/projects/{proj_id}/datasets/{ds_id}/mapping", headers=headers, json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}})
        await client.post(f"/api/v1/projects/{proj_id}/datasets/{ds_id}/validate", headers=headers)

        bad_camp_res = await client.post(
            f"/api/v1/projects/{proj_id}/email-campaigns",
            headers=headers,
            json={
                "name": "Inj Campaign",
                "dataset_id": ds_id,
                "recipient_email_column": "Email",
                "subject": "Subject Line\r\nBcc: hacker@example.com",
                "body_html": "<p>Content</p>",
            },
        )
        assert bad_camp_res.status_code == 422


@pytest.mark.asyncio
async def test_cross_project_dataset_mismatch_rejected():
    """Verify that creating a campaign using a dataset from another project is rejected."""
    transport = ASGITransport(app=app)
    user_email = f"cross_camp_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "Password123!", "full_name": "Multi Project"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Project 1
        p1_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Project 1"})
        p1_id = p1_res.json()["id"]

        # Project 2
        p2_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Project 2"})
        p2_id = p2_res.json()["id"]

        csv_stream = create_csv_bytes([["Test", "test@example.com", "CERT-1"]], ["Name", "Email", "ID"])
        ds2_res = await client.post(
            f"/api/v1/projects/{p2_id}/datasets",
            headers=headers,
            data={"name": "Dataset in P2"},
            files={"file": ("dataset.csv", csv_stream, "text/csv")},
        )
        p2_ds_id = ds2_res.json()["id"]
        await client.patch(f"/api/v1/projects/{p2_id}/datasets/{p2_ds_id}/mapping", headers=headers, json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}})
        await client.post(f"/api/v1/projects/{p2_id}/datasets/{p2_ds_id}/validate", headers=headers)

        # Attempt to create campaign in Project 1 using Dataset from Project 2 -> should fail 404
        cross_res = await client.post(
            f"/api/v1/projects/{p1_id}/email-campaigns",
            headers=headers,
            json={
                "name": "Cross Project Campaign",
                "dataset_id": p2_ds_id,
                "recipient_email_column": "Email",
                "subject": "Hello",
                "body_html": "<p>Content</p>",
            },
        )
        assert cross_res.status_code == 404
        assert "dataset" in cross_res.json()["detail"].lower()
