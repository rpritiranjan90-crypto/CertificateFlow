"""Dataset Security & Multi-Tenant IDOR Protection Tests."""
import io
import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_reject_unsupported_extensions_and_fake_files():
    """Verify non-spreadsheet files and corrupted files are rejected."""
    transport = ASGITransport(app=app)
    unique_email = f"sec_ds_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Sec Tester"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Sec Project"})
        project_id = proj_res.json()["id"]

        # 1. Test .txt upload
        res_txt = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            files={"file": ("malicious.txt", io.BytesIO(b"name,id\nJohn,1"), "text/plain")},
        )
        assert res_txt.status_code == 400
        assert "unsupported" in res_txt.json()["detail"].lower()

        # 2. Test .exe upload
        res_exe = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            files={"file": ("virus.exe", io.BytesIO(b"MZ\x90\x00"), "application/octet-stream")},
        )
        assert res_exe.status_code == 400

        # 3. Test fake XLSX (garbage bytes with .xlsx extension)
        fake_xlsx = io.BytesIO(b"Not an actual ZIP/Excel structure at all")
        res_fake_xlsx = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            files={"file": ("fake.xlsx", fake_xlsx, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        )
        assert res_fake_xlsx.status_code == 400
        assert "not a valid xlsx" in res_fake_xlsx.json()["detail"].lower() or "corrupted" in res_fake_xlsx.json()["detail"].lower()


@pytest.mark.asyncio
async def test_reject_oversized_dataset():
    """Verify spreadsheets exceeding MAX_UPLOAD_SIZE_MB (10MB) are rejected."""
    transport = ASGITransport(app=app)
    unique_email = f"big_ds_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Big DS Tester"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Big DS Proj"})
        project_id = proj_res.json()["id"]

        # Send 11MB CSV
        big_bytes = io.BytesIO(b"A" * (11 * 1024 * 1024))
        res_big = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            files={"file": ("huge.csv", big_bytes, "text/csv")},
        )
        assert res_big.status_code == 400
        assert "exceeds" in res_big.json()["detail"].lower()


@pytest.mark.asyncio
async def test_cross_user_dataset_idor_protection():
    """Verify User B cannot access, preview, modify, validate, or delete User A's dataset."""
    transport = ASGITransport(app=app)
    email_a = f"owner_a_{uuid.uuid4().hex[:8]}@example.com"
    email_b = f"intruder_b_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Setup User A
        res_a = await client.post(
            "/api/v1/auth/register",
            json={"email": email_a, "password": "Password123!", "full_name": "User A"},
        )
        token_a = res_a.json()["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        proj_a = await client.post("/api/v1/projects", headers=headers_a, json={"name": "Project A"})
        project_a_id = proj_a.json()["id"]

        csv_content = io.BytesIO(b"Student Name,Certificate ID\nJane Doe,CERT-999")
        ds_a = await client.post(
            f"/api/v1/projects/{project_a_id}/datasets",
            headers=headers_a,
            files={"file": ("private_data.csv", csv_content, "text/csv")},
        )
        dataset_a_id = ds_a.json()["id"]

        # Setup User B
        res_b = await client.post(
            "/api/v1/auth/register",
            json={"email": email_b, "password": "Password123!", "full_name": "User B"},
        )
        token_b = res_b.json()["access_token"]
        headers_b = {"Authorization": f"Bearer {token_b}"}

        proj_b = await client.post("/api/v1/projects", headers=headers_b, json={"name": "Project B"})
        project_b_id = proj_b.json()["id"]

        # 1. User B attempts GET User A datasets -> 404
        list_attempt = await client.get(f"/api/v1/projects/{project_a_id}/datasets", headers=headers_b)
        assert list_attempt.status_code == 404

        # 2. User B attempts GET User A dataset by ID -> 404
        get_attempt = await client.get(
            f"/api/v1/projects/{project_a_id}/datasets/{dataset_a_id}", headers=headers_b
        )
        assert get_attempt.status_code == 404
        assert "private_data.csv" not in get_attempt.text

        # 3. User B attempts preview User A dataset -> 404
        preview_attempt = await client.post(
            f"/api/v1/projects/{project_a_id}/datasets/{dataset_a_id}/preview",
            headers=headers_b,
        )
        assert preview_attempt.status_code == 404

        # 4. User B attempts PATCH mapping -> 404
        patch_attempt = await client.patch(
            f"/api/v1/projects/{project_a_id}/datasets/{dataset_a_id}/mapping",
            headers=headers_b,
            json={"column_mapping": {"Student Name": "recipient_name"}},
        )
        assert patch_attempt.status_code == 404

        # 5. User B attempts validate User A dataset -> 404
        val_attempt = await client.post(
            f"/api/v1/projects/{project_a_id}/datasets/{dataset_a_id}/validate",
            headers=headers_b,
        )
        assert val_attempt.status_code == 404

        # 6. User B attempts DELETE User A dataset -> 404
        del_attempt = await client.delete(
            f"/api/v1/projects/{project_a_id}/datasets/{dataset_a_id}", headers=headers_b
        )
        assert del_attempt.status_code == 404

        # 7. Verify User A dataset is intact
        get_a = await client.get(
            f"/api/v1/projects/{project_a_id}/datasets/{dataset_a_id}", headers=headers_a
        )
        assert get_a.status_code == 200
        assert get_a.json()["id"] == dataset_a_id
