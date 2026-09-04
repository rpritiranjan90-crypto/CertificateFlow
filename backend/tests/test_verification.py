"""Automated Functional Tests for Certificate Verification Engine (Phase 7)."""
import os
import io
import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from PIL import Image

from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.project import Project
from app.models.template import Template
from app.models.template_field import TemplateField
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow
from app.models.certificate import Certificate
from app.models.certificate_verification_log import CertificateVerificationLog
from app.services.certificate_verification import (
    generate_verification_credentials,
    build_verification_url,
)
from app.services.generation import execute_certificate_generation


@pytest.mark.asyncio
async def test_verification_credentials_entropy_and_hashing():
    """Verify cryptographic token & code generation properties."""
    codes = set()
    for _ in range(100):
        code, token_hash = generate_verification_credentials()
        assert code.startswith("CF-")
        assert len(code) == 19  # CF- + 16 hex chars
        assert len(token_hash) == 64  # SHA-256 hex string
        assert code not in codes
        codes.add(code)

    url = build_verification_url("CF-ABC123XYZ456")
    assert "/verify/CF-ABC123XYZ456" in url


@pytest.mark.asyncio
async def test_certificate_verification_lifecycle_and_audit_logging():
    """Verify public certificate lookup, field sanitization, and audit log generation."""
    transport = ASGITransport(app=app)
    user_email = f"verify_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Register user
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Verify Admin"},
        )
        assert reg_res.status_code == 201
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project via API
        proj_res = await ac.post("/api/v1/projects", headers=headers, json={"name": "Cert Verification Academy"})
        assert proj_res.status_code == 201
        project_id = uuid.UUID(proj_res.json()["id"])

        # Fetch user_id from database
        async with AsyncSessionLocal() as db_session:
            project = await db_session.get(Project, project_id)
            user_id = project.user_id

            # 2. Create Template with Background & QR field
            bg_img = Image.new("RGB", (1200, 800), color=(255, 255, 255))
            bg_path = f"./storage/uploads/test_verify_bg_{uuid.uuid4().hex}.png"
            os.makedirs(os.path.dirname(bg_path), exist_ok=True)
            bg_img.save(bg_path)

            template = Template(
                project_id=project_id,
                name="Verification Template",
                background_image_path=bg_path,
                background_width=1200,
                background_height=800,
            )
            db_session.add(template)
            await db_session.commit()
            await db_session.refresh(template)

            # Add dynamic fields and QR field
            f1 = TemplateField(
                template_id=template.id,
                field_key="recipient_name",
                field_type="text",
                x=200,
                y=300,
                width=800,
                height=60,
                typography={"font_family": "Inter", "font_size": 36, "color": "#000000", "alignment": "center"},
            )
            f2 = TemplateField(
                template_id=template.id,
                field_key="certificate_id",
                field_type="text",
                x=200,
                y=450,
                width=800,
                height=40,
                typography={"font_family": "Inter", "font_size": 20, "color": "#555555", "alignment": "center"},
            )
            f3 = TemplateField(
                template_id=template.id,
                field_key="qr_code",
                field_type="qr_code",
                x=1000,
                y=650,
                width=120,
                height=120,
            )
            db_session.add_all([f1, f2, f3])

            # 3. Create Validated Dataset with Course Column
            dataset = Dataset(
                project_id=project_id,
                name="graduates.csv",
                original_filename="graduates.csv",
                file_path="dummy.csv",
                file_type="csv",
                row_count=1,
                column_count=3,
                status="validated",
                headers=["Name", "ID", "Course"],
                column_mapping={"Name": "recipient_name", "ID": "certificate_id", "Course": "course"},
                validation_summary={"total": 1, "valid": 1, "errors": 0},
            )
            db_session.add(dataset)
            await db_session.commit()
            await db_session.refresh(dataset)

            row = DatasetRow(
                dataset_id=dataset.id,
                row_number=1,
                row_data={"Name": "Ada Lovelace", "ID": "CERT-2026-ADA", "Course": "Quantum Computing 101"},
                validation_status="valid",
            )
            db_session.add(row)
            await db_session.commit()

            # 4. Generate Certificate
            job = await execute_certificate_generation(
                session=db_session,
                project_id=project_id,
                user_id=user_id,
                template_id=template.id,
                dataset_id=dataset.id,
                output_format="png",
            )
            assert job.status == "completed"
            assert job.success_count == 1

        # 5. Fetch generated certificate to get verification code
        list_resp = await ac.get(
            f"/api/v1/projects/{project_id}/certificates",
            headers=headers,
        )
        assert list_resp.status_code == 200
        cert_data = list_resp.json()["certificates"][0]
        v_code = cert_data["verification_code"]
        cert_id = cert_data["id"]
        assert v_code is not None
        assert v_code.startswith("CF-")

        # 6. Public Verification (Unauthenticated)
        pub_resp = await ac.get(f"/api/v1/verify/{v_code}?method=qr")
        assert pub_resp.status_code == 200
        pub_json = pub_resp.json()
        assert pub_json["valid"] is True
        assert pub_json["status"] == "valid"
        assert pub_json["certificate"]["certificate_id"] == "CERT-2026-ADA"
        assert pub_json["certificate"]["recipient_name"] == "Ada Lovelace"
        assert pub_json["certificate"]["course_name"] == "Quantum Computing 101"
        assert pub_json["certificate"]["organization_name"] == "Cert Verification Academy"

        # 7. Minimal Status Endpoint
        status_resp = await ac.get(f"/api/v1/verify/{v_code}/status")
        assert status_resp.status_code == 200
        assert status_resp.json()["valid"] is True
        assert status_resp.json()["status"] == "valid"
        assert status_resp.json()["certificate_id"] == "CERT-2026-ADA"

        # 8. Owner Revokes Certificate
        revoke_resp = await ac.post(
            f"/api/v1/projects/{project_id}/certificates/{cert_id}/revoke",
            headers=headers,
            json={"reason": "Degree awarded in error"},
        )
        assert revoke_resp.status_code == 200
        assert revoke_resp.json()["verification_status"] == "revoked"

        # 9. Public Verification of Revoked Certificate
        pub_revoked = await ac.get(f"/api/v1/verify/{v_code}?method=code")
        assert pub_revoked.status_code == 200
        rev_json = pub_revoked.json()
        assert rev_json["valid"] is False
        assert rev_json["status"] == "revoked"
        assert rev_json["revocation_reason"] == "Degree awarded in error"
        assert rev_json["certificate"] is None

        # 10. Owner Restores Certificate
        restore_resp = await ac.post(
            f"/api/v1/projects/{project_id}/certificates/{cert_id}/restore",
            headers=headers,
        )
        assert restore_resp.status_code == 200
        assert restore_resp.json()["verification_status"] == "valid"

        # Public Verification is valid again
        pub_restored = await ac.get(f"/api/v1/verify/{v_code}")
        assert pub_restored.status_code == 200
        assert pub_restored.json()["valid"] is True

        # 11. View Certificate Verification Audit History
        hist_resp = await ac.get(
            f"/api/v1/projects/{project_id}/certificates/{cert_id}/verification-history",
            headers=headers,
        )
        assert hist_resp.status_code == 200
        hist_json = hist_resp.json()
        assert hist_json["total"] >= 3
        results = [item["verification_result"] for item in hist_json["items"]]
        assert "valid" in results
        assert "revoked" in results

        # 12. Non-existent Code Verification
        notfound_resp = await ac.get("/api/v1/verify/CF-NONEXISTENT99999")
        assert notfound_resp.status_code == 200
        assert notfound_resp.json()["valid"] is False
        assert notfound_resp.json()["status"] == "not_found"

    # Clean test background
    if os.path.exists(bg_path):
        os.remove(bg_path)


@pytest.mark.asyncio
async def test_project_cascade_deletes_verification_logs():
    """Verify that deleting a project cascades and removes certificates and verification logs."""
    transport = ASGITransport(app=app)
    user_email = f"cascade_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Register user
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Cascade Admin"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project
        proj_res = await ac.post("/api/v1/projects", headers=headers, json={"name": "Cascade Verification Test"})
        project_id = uuid.UUID(proj_res.json()["id"])

        cert_id = None
        log_id = None

        async with AsyncSessionLocal() as db_session:
            template = Template(
                project_id=project_id,
                name="T1",
                background_width=800,
                background_height=600,
            )
            dataset = Dataset(
                project_id=project_id,
                name="d.csv",
                original_filename="d.csv",
                file_path="d.csv",
                file_type="csv",
                row_count=1,
                column_count=2,
                status="validated",
                headers=["Name", "ID"],
                column_mapping={"Name": "recipient_name", "ID": "certificate_id"},
                validation_summary={"total": 1, "valid": 1, "errors": 0},
            )
            db_session.add_all([template, dataset])
            await db_session.commit()
            await db_session.refresh(template)
            await db_session.refresh(dataset)

            cascade_code = f"CF-CASC{uuid.uuid4().hex[:10].upper()}"
            cert = Certificate(
                project_id=project_id,
                template_id=template.id,
                dataset_id=dataset.id,
                certificate_id="CERT-CASC-1",
                recipient_name="Cascade User",
                output_format="pdf",
                file_path="dummy.pdf",
                status="generated",
                verification_code=cascade_code,
                verification_token_hash="dummyhash",
                verification_status="valid",
            )
            db_session.add(cert)
            await db_session.commit()
            await db_session.refresh(cert)
            cert_id = cert.id

            log = CertificateVerificationLog(
                certificate_id=cert.id,
                project_id=project_id,
                verification_code_entered=cascade_code,
                verification_result="valid",
                verification_method="qr",
            )
            db_session.add(log)
            await db_session.commit()
            await db_session.refresh(log)
            log_id = log.id

        # Delete project via API
        del_resp = await ac.delete(
            f"/api/v1/projects/{project_id}",
            headers=headers,
        )
        assert del_resp.status_code == 200

        # Verify certificate and logs are deleted
        async with AsyncSessionLocal() as db_session:
            res_c = await db_session.get(Certificate, cert_id)
            assert res_c is None

            res_l = await db_session.get(CertificateVerificationLog, log_id)
            assert res_l is None
