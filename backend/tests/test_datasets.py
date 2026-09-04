"""Dataset Ingestion, Preview, Mapping & Validation Tests."""
import io
import os
import uuid
import pytest
import pandas as pd
from httpx import AsyncClient, ASGITransport
from sqlalchemy import select
from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.project import Project
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow


def create_csv_bytes(data: list, headers: list) -> io.BytesIO:
    """Helper to generate in-memory CSV file bytes."""
    df = pd.DataFrame(data, columns=headers)
    buf = io.BytesIO()
    df.to_csv(buf, index=False, encoding="utf-8")
    buf.seek(0)
    return buf


def create_xlsx_bytes(data: list, headers: list) -> io.BytesIO:
    """Helper to generate in-memory XLSX file bytes."""
    df = pd.DataFrame(data, columns=headers)
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Recipients")
    buf.seek(0)
    return buf


@pytest.mark.asyncio
async def test_dataset_csv_and_xlsx_ingestion_lifecycle():
    """Verify complete CRUD, preview, mapping, and validation lifecycle for CSV and XLSX datasets."""
    transport = ASGITransport(app=app)
    unique_email = f"dataset_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register user
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Dataset Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project
        proj_res = await client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Hackathon 2026 Batch"},
        )
        project_id = proj_res.json()["id"]

        # 1. List datasets initially -> 0
        list_res = await client.get(f"/api/v1/projects/{project_id}/datasets", headers=headers)
        assert list_res.status_code == 200
        assert list_res.json()["total"] == 0

        # 2. Upload CSV dataset
        csv_data = [
            ["Alice Walker", "Python Mastery", "2026-05-15", "CERT-1001", "Acme University"],
            ["Bob Smith", "Python Mastery", "2026-05-15", "CERT-1002", "Acme University"],
            ["Charlie Brown", "Python Mastery", "2026-05-15", "CERT-1003", "Acme University"],
        ]
        csv_headers = ["Student Name", "Course", "Completion Date", "Certificate ID", "College Name"]
        csv_stream = create_csv_bytes(csv_data, csv_headers)

        upload_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            data={"name": "Spring 2026 Graduates"},
            files={"file": ("graduates.csv", csv_stream, "text/csv")},
        )
        assert upload_res.status_code == 201
        dataset = upload_res.json()
        dataset_id = dataset["id"]
        assert dataset["name"] == "Spring 2026 Graduates"
        assert dataset["row_count"] == 3
        assert dataset["column_count"] == 5
        assert dataset["file_type"] == "csv"
        assert "Student Name" in dataset["headers"]
        # Auto-suggestion mapping check
        assert dataset["column_mapping"].get("Student Name") == "recipient_name"
        assert dataset["column_mapping"].get("Certificate ID") == "certificate_id"

        # 3. Get dataset by ID
        get_res = await client.get(f"/api/v1/projects/{project_id}/datasets/{dataset_id}", headers=headers)
        assert get_res.status_code == 200
        assert get_res.json()["id"] == dataset_id

        # 4. Preview dataset
        preview_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/preview?limit=2&offset=0",
            headers=headers,
        )
        assert preview_res.status_code == 200
        preview_data = preview_res.json()
        assert preview_data["total_rows"] == 3
        assert len(preview_data["rows"]) == 2
        assert preview_data["rows"][0]["row_number"] == 1
        assert preview_data["rows"][0]["row_data"]["Student Name"] == "Alice Walker"

        # 5. Update column mapping
        mapping_res = await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={
                "column_mapping": {
                    "Student Name": "recipient_name",
                    "Course": "course_name",
                    "Completion Date": "date",
                    "Certificate ID": "certificate_id",
                    "College Name": "organization_name",
                }
            },
        )
        assert mapping_res.status_code == 200
        assert mapping_res.json()["status"] == "mapped"

        # 6. Validate dataset (all valid)
        val_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate",
            headers=headers,
        )
        assert val_res.status_code == 200
        val_data = val_res.json()
        assert val_data["status"] == "validated"
        assert val_data["validation_summary"]["total_rows"] == 3
        assert val_data["validation_summary"]["valid_rows"] == 3
        assert val_data["validation_summary"]["error_rows"] == 0

        # 7. Upload XLSX dataset
        xlsx_data = [
            ["Diana Prince", "AWS Cloud", "2026-06-01", "CERT-2001"],
            ["Evan Wright", "AWS Cloud", "2026-06-01", "CERT-2002"],
        ]
        xlsx_headers = ["Recipient Name", "Course Name", "Issue Date", "Certificate ID"]
        xlsx_stream = create_xlsx_bytes(xlsx_data, xlsx_headers)

        upload_xlsx = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            files={"file": ("cloud_cohort.xlsx", xlsx_stream, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        )
        assert upload_xlsx.status_code == 201
        assert upload_xlsx.json()["file_type"] == "xlsx"
        assert upload_xlsx.json()["row_count"] == 2

        # 8. Delete dataset
        del_res = await client.delete(f"/api/v1/projects/{project_id}/datasets/{dataset_id}", headers=headers)
        assert del_res.status_code == 200
        assert del_res.json()["success"] is True

        # Verify 404 after delete
        get_after = await client.get(f"/api/v1/projects/{project_id}/datasets/{dataset_id}", headers=headers)
        assert get_after.status_code == 404


@pytest.mark.asyncio
async def test_dataset_validation_engine_error_detection():
    """Verify validation engine catches empty rows, missing required fields, duplicates, and bad dates."""
    transport = ASGITransport(app=app)
    unique_email = f"val_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Validation Tester"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Validation Project"})
        project_id = proj_res.json()["id"]

        # Dataset with various errors:
        # Row 1: Valid
        # Row 2: Missing recipient name
        # Row 3: Duplicate cert ID ("CERT-101")
        # Row 4: Invalid date ("not-a-date")
        # Row 5: Missing certificate ID
        test_data = [
            ["Alice Walker", "CERT-101", "2026-05-15"],
            ["", "CERT-102", "2026-05-15"],
            ["Charlie Brown", "CERT-101", "2026-05-15"],
            ["Diana Prince", "CERT-104", "invalid-date-string"],
            ["Evan Wright", "", "2026-05-15"],
        ]
        test_headers = ["Name", "CertID", "Date"]
        stream = create_csv_bytes(test_data, test_headers)

        upload_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            files={"file": ("flawed_data.csv", stream, "text/csv")},
        )
        assert upload_res.status_code == 201
        dataset_id = upload_res.json()["id"]

        # Configure mapping
        await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={
                "column_mapping": {
                    "Name": "recipient_name",
                    "CertID": "certificate_id",
                    "Date": "date",
                }
            },
        )

        # Trigger validation
        val_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate",
            headers=headers,
        )
        assert val_res.status_code == 200
        summary = val_res.json()["validation_summary"]
        assert summary["total_rows"] == 5
        assert summary["valid_rows"] == 1
        assert summary["error_rows"] == 4

        # Verify error codes
        codes = [e["code"] for e in summary["errors"]]
        assert "REQUIRED" in codes
        assert "DUPLICATE" in codes
        assert "INVALID_DATE" in codes


@pytest.mark.asyncio
async def test_project_cascade_deletes_datasets_and_rows():
    """Verify deleting a Project cascades and deletes datasets and dataset_rows."""
    transport = ASGITransport(app=app)
    unique_email = f"cascade_ds_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Cascade DS"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Cascade DS Proj"})
        project_id = uuid.UUID(proj_res.json()["id"])

        stream = create_csv_bytes([["John", "C-1"]], ["Name", "ID"])
        upload_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            files={"file": ("test.csv", stream, "text/csv")},
        )
        dataset_id = uuid.UUID(upload_res.json()["id"])

        # Delete project
        del_proj = await client.delete(f"/api/v1/projects/{project_id}", headers=headers)
        assert del_proj.status_code == 200

        # Verify in DB that dataset and rows are removed by cascade
        async with AsyncSessionLocal() as db:
            q_ds = await db.execute(select(Dataset).where(Dataset.id == dataset_id))
            assert q_ds.scalar_one_or_none() is None

            q_rows = await db.execute(select(DatasetRow).where(DatasetRow.dataset_id == dataset_id))
            assert len(q_rows.scalars().all()) == 0
