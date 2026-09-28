"""Certificate Generation Engine Functional Test Suite."""
import io
import os
import zipfile
import uuid
import pytest
import pandas as pd
from httpx import AsyncClient, ASGITransport
from sqlalchemy import select

from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.project import Project
from app.models.template import Template
from app.models.dataset import Dataset
from app.models.generation_job import GenerationJob
from app.models.certificate import Certificate


def create_csv_bytes(data: list, headers: list) -> io.BytesIO:
    """Helper to generate in-memory CSV file bytes."""
    df = pd.DataFrame(data, columns=headers)
    buf = io.BytesIO()
    df.to_csv(buf, index=False, encoding="utf-8")
    buf.seek(0)
    return buf


@pytest.mark.asyncio
async def test_certificate_generation_lifecycle_png_and_pdf():
    """Tests complete generation lifecycle for PNG & PDF certificates, single download, ZIP batch download, and deletion."""
    transport = ASGITransport(app=app)
    unique_email = f"cert_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Register & authenticate
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Cert Generator"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Create Project
        proj_res = await client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Annual Web Development Awards"},
        )
        project_id = proj_res.json()["id"]

        # 3. Create Template with dynamic fields
        tmpl_res = await client.post(
            f"/api/v1/projects/{project_id}/templates",
            headers=headers,
            json={"name": "Honor Certificate"},
        )
        template_id = tmpl_res.json()["id"]

        update_tmpl_res = await client.patch(
            f"/api/v1/projects/{project_id}/templates/{template_id}",
            headers=headers,
            json={
                "name": "Honor Certificate",
                "fields": [
                    {
                        "field_key": "recipient_name",
                        "field_type": "text",
                        "x": 100,
                        "y": 200,
                        "width": 600,
                        "height": 50,
                        "typography": {
                            "font_family": "Playfair Display",
                            "font_size": 40,
                            "font_weight": "bold",
                            "color": "#1E293B",
                            "alignment": "center",
                        },
                        "z_index": 1,
                    },
                    {
                        "field_key": "course_name",
                        "field_type": "text",
                        "x": 100,
                        "y": 300,
                        "width": 600,
                        "height": 40,
                        "typography": {
                            "font_family": "Inter",
                            "font_size": 24,
                            "color": "#475569",
                            "alignment": "center",
                        },
                        "z_index": 2,
                    },
                    {
                        "field_key": "date",
                        "field_type": "text",
                        "x": 100,
                        "y": 400,
                        "width": 300,
                        "height": 30,
                        "typography": {
                            "font_family": "Inter",
                            "font_size": 18,
                            "color": "#64748B",
                            "alignment": "left",
                        },
                        "z_index": 3,
                    },
                    {
                        "field_key": "certificate_id",
                        "field_type": "text",
                        "x": 500,
                        "y": 400,
                        "width": 200,
                        "height": 30,
                        "typography": {
                            "font_family": "Roboto",
                            "font_size": 18,
                            "color": "#64748B",
                            "alignment": "right",
                        },
                        "z_index": 4,
                    },
                ],
            },
        )
        assert update_tmpl_res.status_code == 200

        # 4. Upload & Validate Dataset
        csv_rows = [
            ["Jane Eleanor Doe", "Advanced Full Stack Web", "2026-09-04", "CERT-001"],
            ["Johnathan Smith", "Advanced Full Stack Web", "2026-09-04", "CERT-002"],
            ["Alex Rodriguez", "Advanced Full Stack Web", "2026-09-04", "CERT-003"],
        ]
        csv_headers = ["Student Name", "Course Title", "Issue Date", "Cert No"]
        csv_stream = create_csv_bytes(csv_rows, csv_headers)

        ds_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            data={"name": "Award Recipients"},
            files={"file": ("recipients.csv", csv_stream, "text/csv")},
        )
        assert ds_res.status_code == 201
        dataset_id = ds_res.json()["id"]

        # Map columns
        map_res = await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={
                "column_mapping": {
                    "Student Name": "recipient_name",
                    "Course Title": "course_name",
                    "Issue Date": "date",
                    "Cert No": "certificate_id",
                }
            },
        )
        assert map_res.status_code == 200

        # Validate dataset
        val_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate",
            headers=headers,
        )
        assert val_res.status_code == 200
        assert val_res.json()["status"] == "validated"

        # 5. Generate PNG Certificates
        gen_png_res = await client.post(
            f"/api/v1/projects/{project_id}/certificates/generate",
            headers=headers,
            json={
                "template_id": template_id,
                "dataset_id": dataset_id,
                "output_format": "png",
            },
        )
        assert gen_png_res.status_code == 201
        png_job = gen_png_res.json()
        assert png_job["status"] == "completed"
        assert png_job["total_count"] == 3
        assert png_job["success_count"] == 3
        assert png_job["failed_count"] == 0
        assert png_job["progress"] == 100.0
        job_id = png_job["id"]

        # 6. Check Job Status Endpoint
        job_status_res = await client.get(
            f"/api/v1/projects/{project_id}/generation-jobs/{job_id}",
            headers=headers,
        )
        assert job_status_res.status_code == 200
        assert job_status_res.json()["id"] == job_id

        # 7. List Certificates
        list_certs_res = await client.get(
            f"/api/v1/projects/{project_id}/certificates",
            headers=headers,
        )
        assert list_certs_res.status_code == 200
        certs = list_certs_res.json()["certificates"]
        assert len(certs) == 3
        cert_to_test = certs[0]

        # 8. Get Single Certificate
        get_cert_res = await client.get(
            f"/api/v1/projects/{project_id}/certificates/{cert_to_test['id']}",
            headers=headers,
        )
        assert get_cert_res.status_code == 200
        assert get_cert_res.json()["certificate_id"] in {"CERT-001", "CERT-002", "CERT-003"}

        # 9. Download Single PNG Certificate
        dl_png_res = await client.get(
            f"/api/v1/projects/{project_id}/certificates/{cert_to_test['id']}/download",
            headers=headers,
        )
        assert dl_png_res.status_code == 200
        assert "image/png" in dl_png_res.headers.get("content-type", "")
        assert len(dl_png_res.content) > 1000

        # 10. Download Batch ZIP Archive
        dl_zip_res = await client.get(
            f"/api/v1/projects/{project_id}/generation-jobs/{job_id}/download",
            headers=headers,
        )
        assert dl_zip_res.status_code == 200
        assert "application/zip" in dl_zip_res.headers.get("content-type", "")
        with zipfile.ZipFile(io.BytesIO(dl_zip_res.content), "r") as zf:
            namelist = zf.namelist()
            assert len(namelist) == 3
            assert any("CERT-001" in n for n in namelist)

        # 11. Generate PDF Certificates
        gen_pdf_res = await client.post(
            f"/api/v1/projects/{project_id}/certificates/generate",
            headers=headers,
            json={
                "template_id": template_id,
                "dataset_id": dataset_id,
                "output_format": "pdf",
            },
        )
        assert gen_pdf_res.status_code == 201
        pdf_job = gen_pdf_res.json()
        assert pdf_job["status"] == "completed"
        assert pdf_job["success_count"] == 3

        # List with PDF format filter
        pdf_certs_res = await client.get(
            f"/api/v1/projects/{project_id}/certificates",
            headers=headers,
        )
        all_certs = pdf_certs_res.json()["certificates"]
        pdf_cert = next(c for c in all_certs if c["output_format"] == "pdf")

        # Download PDF Certificate & Verify header
        dl_pdf_res = await client.get(
            f"/api/v1/projects/{project_id}/certificates/{pdf_cert['id']}/download",
            headers=headers,
        )
        assert dl_pdf_res.status_code == 200
        assert "application/pdf" in dl_pdf_res.headers.get("content-type", "")
        assert dl_pdf_res.content.startswith(b"%PDF")

        # 12. Delete Certificate
        del_res = await client.delete(
            f"/api/v1/projects/{project_id}/certificates/{cert_to_test['id']}",
            headers=headers,
        )
        assert del_res.status_code == 204

        # Confirm deleted
        check_del_res = await client.get(
            f"/api/v1/projects/{project_id}/certificates/{cert_to_test['id']}",
            headers=headers,
        )
        assert check_del_res.status_code == 404


@pytest.mark.asyncio
async def test_certificate_regeneration_lifecycle():
    """Verify that single certificates can be regenerated after initial generation."""
    transport = ASGITransport(app=app)
    unique_email = f"cert_regen_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Regen User"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Regen Project"})
        project_id = proj_res.json()["id"]

        tmpl_res = await client.post(f"/api/v1/projects/{project_id}/templates", headers=headers, json={"name": "Regen Template"})
        template_id = tmpl_res.json()["id"]

        csv_stream = create_csv_bytes([["Regen Student", "CERT-REGEN-01"]], ["Name", "ID"])
        ds_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            data={"name": "Regen Dataset"},
            files={"file": ("dataset.csv", csv_stream, "text/csv")},
        )
        dataset_id = ds_res.json()["id"]

        await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}},
        )
        await client.post(f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate", headers=headers)

        # Generate initial certificate
        gen_res = await client.post(
            f"/api/v1/projects/{project_id}/certificates/generate",
            headers=headers,
            json={"template_id": template_id, "dataset_id": dataset_id, "output_format": "pdf"},
        )
        assert gen_res.status_code == 201

        list_res = await client.get(f"/api/v1/projects/{project_id}/certificates", headers=headers)
        cert_id = list_res.json()["certificates"][0]["id"]

        # Call regenerate endpoint
        regen_res = await client.post(
            f"/api/v1/projects/{project_id}/certificates/{cert_id}/regenerate",
            headers=headers,
        )
        assert regen_res.status_code == 200
        assert regen_res.json()["status"] == "generated"
        assert regen_res.json()["recipient_name"] == "Regen Student"



@pytest.mark.asyncio
async def test_generation_skips_invalid_rows_and_handles_unvalidated_dataset():
    """Verify that generation only processes valid rows and rejects unvalidated datasets."""
    transport = ASGITransport(app=app)
    unique_email = f"cert_val_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register user & project
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Validation User"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Testing Validations"},
        )
        project_id = proj_res.json()["id"]

        # Template
        tmpl_res = await client.post(
            f"/api/v1/projects/{project_id}/templates",
            headers=headers,
            json={"name": "Base Template"},
        )
        template_id = tmpl_res.json()["id"]

        # Upload CSV with 1 duplicate (invalid) row
        csv_rows = [
            ["Valid Recipient 1", "Python", "2026-05-15", "CERT-DUP-01"],
            ["Valid Recipient 2", "Python", "2026-05-15", "CERT-DUP-02"],
            ["Invalid Duplicate", "Python", "2026-05-15", "CERT-DUP-01"],  # Duplicate ID
        ]
        csv_headers = ["Name", "Course", "Date", "ID"]
        csv_stream = create_csv_bytes(csv_rows, csv_headers)

        ds_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            data={"name": "Recipients with Duplicate"},
            files={"file": ("dataset.csv", csv_stream, "text/csv")},
        )
        dataset_id = ds_res.json()["id"]

        # Map columns
        await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={
                "column_mapping": {
                    "Name": "recipient_name",
                    "Course": "course_name",
                    "Date": "date",
                    "ID": "certificate_id",
                }
            },
        )

        # 1. Attempt generation BEFORE validation -> should fail 400
        pre_val_gen = await client.post(
            f"/api/v1/projects/{project_id}/certificates/generate",
            headers=headers,
            json={
                "template_id": template_id,
                "dataset_id": dataset_id,
                "output_format": "pdf",
            },
        )
        assert pre_val_gen.status_code == 400
        assert "validated" in pre_val_gen.json()["detail"].lower()

        # 2. Run validation -> 2 valid, 1 invalid
        val_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate",
            headers=headers,
        )
        assert val_res.status_code == 200
        assert val_res.json()["validation_summary"]["valid_rows"] == 2
        assert val_res.json()["validation_summary"]["error_rows"] == 1

        # 3. Generate certificates -> only 2 certificates generated
        gen_res = await client.post(
            f"/api/v1/projects/{project_id}/certificates/generate",
            headers=headers,
            json={
                "template_id": template_id,
                "dataset_id": dataset_id,
                "output_format": "pdf",
            },
        )
        assert gen_res.status_code == 201
        job = gen_res.json()
        assert job["total_count"] == 2
        assert job["success_count"] == 2
        assert job["failed_count"] == 0


@pytest.mark.asyncio
async def test_project_cascade_deletes_certificates_and_jobs():
    """Verify that deleting a project cascades to its certificates and generation jobs."""
    transport = ASGITransport(app=app)
    unique_email = f"cert_cascade_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Cascade Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Temporary Project"},
        )
        project_id = proj_res.json()["id"]

        tmpl_res = await client.post(
            f"/api/v1/projects/{project_id}/templates",
            headers=headers,
            json={"name": "Temp Template"},
        )
        template_id = tmpl_res.json()["id"]

        csv_stream = create_csv_bytes([["Test User", "CERT-99"]], ["Name", "ID"])
        ds_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            data={"name": "Temp Dataset"},
            files={"file": ("recipients.csv", csv_stream, "text/csv")},
        )
        dataset_id = ds_res.json()["id"]

        await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}},
        )
        await client.post(f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate", headers=headers)

        # Generate
        gen_res = await client.post(
            f"/api/v1/projects/{project_id}/certificates/generate",
            headers=headers,
            json={"template_id": template_id, "dataset_id": dataset_id, "output_format": "png"},
        )
        assert gen_res.status_code == 201

        # Delete Project
        del_proj_res = await client.delete(f"/api/v1/projects/{project_id}", headers=headers)
        assert del_proj_res.status_code in {200, 204}

        # Verify DB cascade
        project_uuid = uuid.UUID(project_id)
        async with AsyncSessionLocal() as session:
            certs = (await session.execute(select(Certificate).where(Certificate.project_id == project_uuid))).scalars().all()
            jobs = (await session.execute(select(GenerationJob).where(GenerationJob.project_id == project_uuid))).scalars().all()
            assert len(certs) == 0
            assert len(jobs) == 0

