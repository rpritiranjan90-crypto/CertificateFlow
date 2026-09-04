"""Certificate & Generation Job Security & Authorization (IDOR) Test Suite."""
import io
import uuid
import pytest
import pandas as pd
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
async def test_cross_user_certificate_idor_protection():
    """Verify that User B cannot view, download, generate, or delete certificates from User A's projects."""
    transport = ASGITransport(app=app)
    user_a_email = f"user_a_cert_{uuid.uuid4().hex[:8]}@example.com"
    user_b_email = f"user_b_cert_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Register User A
        res_a = await client.post(
            "/api/v1/auth/register",
            json={"email": user_a_email, "password": "Password123!", "full_name": "User A"},
        )
        token_a = res_a.json()["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        # 2. Register User B
        res_b = await client.post(
            "/api/v1/auth/register",
            json={"email": user_b_email, "password": "Password123!", "full_name": "User B"},
        )
        token_b = res_b.json()["access_token"]
        headers_b = {"Authorization": f"Bearer {token_b}"}

        # 3. User A creates project, template, dataset, and generates certificates
        proj_res = await client.post("/api/v1/projects", headers=headers_a, json={"name": "User A Confidential"})
        proj_a_id = proj_res.json()["id"]

        tmpl_res = await client.post(f"/api/v1/projects/{proj_a_id}/templates", headers=headers_a, json={"name": "A Template"})
        tmpl_a_id = tmpl_res.json()["id"]

        csv_stream = create_csv_bytes([["Confidential Recipient", "CERT-SECRET-1"]], ["Name", "ID"])
        ds_res = await client.post(
            f"/api/v1/projects/{proj_a_id}/datasets",
            headers=headers_a,
            data={"name": "A Dataset"},
            files={"file": ("dataset.csv", csv_stream, "text/csv")},
        )
        ds_a_id = ds_res.json()["id"]

        await client.patch(
            f"/api/v1/projects/{proj_a_id}/datasets/{ds_a_id}/mapping",
            headers=headers_a,
            json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}},
        )
        await client.post(f"/api/v1/projects/{proj_a_id}/datasets/{ds_a_id}/validate", headers=headers_a)

        gen_res = await client.post(
            f"/api/v1/projects/{proj_a_id}/certificates/generate",
            headers=headers_a,
            json={"template_id": tmpl_a_id, "dataset_id": ds_a_id, "output_format": "pdf"},
        )
        job_a_id = gen_res.json()["id"]

        list_res = await client.get(f"/api/v1/projects/{proj_a_id}/certificates", headers=headers_a)
        cert_a_id = list_res.json()["certificates"][0]["id"]

        # --- Attack Vector 1: User B tries to generate certificates on User A's project ---
        res_atk_gen = await client.post(
            f"/api/v1/projects/{proj_a_id}/certificates/generate",
            headers=headers_b,
            json={"template_id": tmpl_a_id, "dataset_id": ds_a_id, "output_format": "pdf"},
        )
        assert res_atk_gen.status_code == 404

        # --- Attack Vector 2: User B tries to get User A's generation job status ---
        res_atk_job = await client.get(
            f"/api/v1/projects/{proj_a_id}/generation-jobs/{job_a_id}",
            headers=headers_b,
        )
        assert res_atk_job.status_code == 404

        # --- Attack Vector 3: User B tries to list User A's certificates ---
        res_atk_list = await client.get(
            f"/api/v1/projects/{proj_a_id}/certificates",
            headers=headers_b,
        )
        assert res_atk_list.status_code == 404

        # --- Attack Vector 4: User B tries to get User A's single certificate ---
        res_atk_cert = await client.get(
            f"/api/v1/projects/{proj_a_id}/certificates/{cert_a_id}",
            headers=headers_b,
        )
        assert res_atk_cert.status_code == 404

        # --- Attack Vector 5: User B tries to download User A's single certificate ---
        res_atk_dl = await client.get(
            f"/api/v1/projects/{proj_a_id}/certificates/{cert_a_id}/download",
            headers=headers_b,
        )
        assert res_atk_dl.status_code == 404

        # --- Attack Vector 6: User B tries to download User A's job ZIP archive ---
        res_atk_zip = await client.get(
            f"/api/v1/projects/{proj_a_id}/generation-jobs/{job_a_id}/download",
            headers=headers_b,
        )
        assert res_atk_zip.status_code == 404

        # --- Attack Vector 7: User B tries to delete User A's certificate ---
        res_atk_del = await client.delete(
            f"/api/v1/projects/{proj_a_id}/certificates/{cert_a_id}",
            headers=headers_b,
        )
        assert res_atk_del.status_code == 404

        # --- Attack Vector 8: User B tries to regenerate User A's certificate ---
        res_atk_regen = await client.post(
            f"/api/v1/projects/{proj_a_id}/certificates/{cert_a_id}/regenerate",
            headers=headers_b,
        )
        assert res_atk_regen.status_code == 404



@pytest.mark.asyncio
async def test_cross_project_resource_combination_rejected():
    """Verify that templates or datasets from another project cannot be combined for generation."""
    transport = ASGITransport(app=app)
    user_email = f"cross_proj_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "Password123!", "full_name": "Multi Project Owner"},
        )
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Project 1
        proj_1_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Project One"})
        p1_id = proj_1_res.json()["id"]

        tmpl_1_res = await client.post(f"/api/v1/projects/{p1_id}/templates", headers=headers, json={"name": "Template 1"})
        p1_tmpl_id = tmpl_1_res.json()["id"]

        # Project 2
        proj_2_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Project Two"})
        p2_id = proj_2_res.json()["id"]

        csv_stream = create_csv_bytes([["User 1", "CERT-1"]], ["Name", "ID"])
        ds_2_res = await client.post(
            f"/api/v1/projects/{p2_id}/datasets",
            headers=headers,
            data={"name": "Dataset in Project 2"},
            files={"file": ("dataset.csv", csv_stream, "text/csv")},
        )
        p2_ds_id = ds_2_res.json()["id"]

        await client.patch(
            f"/api/v1/projects/{p2_id}/datasets/{p2_ds_id}/mapping",
            headers=headers,
            json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}},
        )
        await client.post(f"/api/v1/projects/{p2_id}/datasets/{p2_ds_id}/validate", headers=headers)

        # Try to generate in Project 1 using Dataset from Project 2 -> should fail 404
        cross_ds_res = await client.post(
            f"/api/v1/projects/{p1_id}/certificates/generate",
            headers=headers,
            json={"template_id": p1_tmpl_id, "dataset_id": p2_ds_id, "output_format": "pdf"},
        )
        assert cross_ds_res.status_code == 404
        assert "dataset" in cross_ds_res.json()["detail"].lower()

        # Try to generate in Project 2 using Template from Project 1 -> should fail 404
        cross_tmpl_res = await client.post(
            f"/api/v1/projects/{p2_id}/certificates/generate",
            headers=headers,
            json={"template_id": p1_tmpl_id, "dataset_id": p2_ds_id, "output_format": "pdf"},
        )
        assert cross_tmpl_res.status_code == 404
        assert "template" in cross_tmpl_res.json()["detail"].lower()


@pytest.mark.asyncio
async def test_invalid_output_format_rejected():
    """Verify that invalid output format strings are rejected cleanly."""
    transport = ASGITransport(app=app)
    user_email = f"format_test_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "Password123!", "full_name": "Format Tester"},
        )
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Format Project"})
        proj_id = proj_res.json()["id"]

        invalid_gen_res = await client.post(
            f"/api/v1/projects/{proj_id}/certificates/generate",
            headers=headers,
            json={
                "template_id": str(uuid.uuid4()),
                "dataset_id": str(uuid.uuid4()),
                "output_format": "exe",
            },
        )
        assert invalid_gen_res.status_code in {400, 422}
