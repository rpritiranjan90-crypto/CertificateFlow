"""Automated Security & Multi-Tenant IDOR Tests for Certificate Verification (Phase 7)."""
import urllib.parse
import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from fastapi import status, Request

from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.project import Project
from app.models.template import Template
from app.models.dataset import Dataset
from app.models.certificate import Certificate
from app.models.certificate_verification_log import CertificateVerificationLog
from app.core.rate_limit import check_rate_limit
from app.services.certificate_verification import generate_verification_credentials


@pytest.mark.asyncio
async def test_cross_user_certificate_verification_idor_protection():
    """Verify that User B cannot revoke, restore, or view verification logs for User A's certificate."""
    transport = ASGITransport(app=app)
    user_a_email = f"user_a_{uuid.uuid4().hex[:8]}@example.com"
    user_b_email = f"user_b_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Register User A
        reg_a = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_a_email, "password": "SecurePasswordA123!", "full_name": "User A"},
        )
        token_a = reg_a.json()["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        # Register User B
        reg_b = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_b_email, "password": "SecurePasswordB123!", "full_name": "User B Attacker"},
        )
        token_b = reg_b.json()["access_token"]
        headers_b = {"Authorization": f"Bearer {token_b}"}

        # User A creates project
        proj_res = await ac.post("/api/v1/projects", headers=headers_a, json={"name": "User A Confidential Project"})
        proj_a_id = uuid.UUID(proj_res.json()["id"])

        cert_a_id = None
        async with AsyncSessionLocal() as db_session:
            tmpl_a = Template(project_id=proj_a_id, name="Template A", background_width=800, background_height=600)
            ds_a = Dataset(
                project_id=proj_a_id,
                name="data_a.csv",
                original_filename="data_a.csv",
                file_path="dummy.csv",
                file_type="csv",
                row_count=1,
                column_count=2,
                status="validated",
                headers=["Name", "ID"],
                column_mapping={"Name": "recipient_name", "ID": "certificate_id"},
                validation_summary={"total": 1, "valid": 1, "errors": 0},
            )
            db_session.add_all([tmpl_a, ds_a])
            await db_session.commit()
            await db_session.refresh(tmpl_a)
            await db_session.refresh(ds_a)

            v_code_a, v_hash_a = generate_verification_credentials()
            cert_a = Certificate(
                project_id=proj_a_id,
                template_id=tmpl_a.id,
                dataset_id=ds_a.id,
                certificate_id="CERT-SECRET-A",
                recipient_name="Confidential Recipient",
                output_format="pdf",
                file_path="secret_path.pdf",
                status="generated",
                verification_code=v_code_a,
                verification_token_hash=v_hash_a,
                verification_status="valid",
            )
            db_session.add(cert_a)
            await db_session.commit()
            await db_session.refresh(cert_a)
            cert_a_id = cert_a.id

        # 1. User B tries to REVOKE User A's certificate -> 404
        revoke_b = await ac.post(
            f"/api/v1/projects/{proj_a_id}/certificates/{cert_a_id}/revoke",
            headers=headers_b,
            json={"reason": "Unauthorized malicious revocation"},
        )
        assert revoke_b.status_code == status.HTTP_404_NOT_FOUND

        # 2. User B tries to RESTORE User A's certificate -> 404
        restore_b = await ac.post(
            f"/api/v1/projects/{proj_a_id}/certificates/{cert_a_id}/restore",
            headers=headers_b,
        )
        assert restore_b.status_code == status.HTTP_404_NOT_FOUND

        # 3. User B tries to view User A's certificate verification history -> 404
        hist_b = await ac.get(
            f"/api/v1/projects/{proj_a_id}/certificates/{cert_a_id}/verification-history",
            headers=headers_b,
        )
        assert hist_b.status_code == status.HTTP_404_NOT_FOUND

        # 4. User B tries to view User A's project verification history -> 404
        proj_hist_b = await ac.get(
            f"/api/v1/projects/{proj_a_id}/verification-history",
            headers=headers_b,
        )
        assert proj_hist_b.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.asyncio
async def test_public_endpoint_data_minimization_and_anti_leakage():
    """Verify that public verification endpoint never returns emails, passwords, file paths, or private IDs."""
    transport = ASGITransport(app=app)
    user_email = f"strict_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Strict Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await ac.post("/api/v1/projects", headers=headers, json={"name": "Strict Public Project"})
        project_id = uuid.UUID(proj_res.json()["id"])

        v_code = None
        v_hash = None
        cert_id = None
        async with AsyncSessionLocal() as db_session:
            template = Template(project_id=project_id, name="Public Tmpl", background_width=800, background_height=600)
            dataset = Dataset(
                project_id=project_id,
                name="secret_recipients.xlsx",
                original_filename="secret_recipients.xlsx",
                file_path="./storage/secret_recipients.xlsx",
                file_type="xlsx",
                row_count=1,
                column_count=3,
                status="validated",
                headers=["Name", "ID", "Email"],
                column_mapping={"Name": "recipient_name", "ID": "certificate_id", "Email": "email"},
                validation_summary={"total": 1, "valid": 1, "errors": 0},
            )
            db_session.add_all([template, dataset])
            await db_session.commit()
            await db_session.refresh(template)
            await db_session.refresh(dataset)

            v_code, v_hash = generate_verification_credentials()
            cert = Certificate(
                project_id=project_id,
                template_id=template.id,
                dataset_id=dataset.id,
                certificate_id="CERT-PUBLIC-SAFE-1",
                recipient_name="Alice Candidate",
                output_format="pdf",
                file_path="./storage/certificates/confidential_file_123.pdf",
                status="generated",
                verification_code=v_code,
                verification_token_hash=v_hash,
                verification_status="valid",
            )
            db_session.add(cert)
            await db_session.commit()
            await db_session.refresh(cert)
            cert_id = cert.id

        resp = await ac.get(f"/api/v1/verify/{v_code}")
        assert resp.status_code == 200
        raw_text = resp.text

        # Strict checks: No private data in response payload
        assert "confidential_file_123" not in raw_text
        assert "storage/certificates" not in raw_text
        assert "secret_recipients" not in raw_text
        assert user_email not in raw_text
        assert str(project_id) not in raw_text
        assert str(cert_id) not in raw_text
        assert v_hash not in raw_text


@pytest.mark.asyncio
async def test_tampered_token_hash_constant_time_rejection():
    """Verify that if database token hash is tampered, constant-time validation rejects it."""
    transport = ASGITransport(app=app)
    user_email = f"tamper_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Tamper Test"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await ac.post("/api/v1/projects", headers=headers, json={"name": "Tamper Protection Test"})
        project_id = uuid.UUID(proj_res.json()["id"])

        async with AsyncSessionLocal() as db_session:
            template = Template(project_id=project_id, name="T", background_width=800, background_height=600)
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

            test_code = f"CF-TAMPER{uuid.uuid4().hex[:10].upper()}"
            cert = Certificate(
                project_id=project_id,
                template_id=template.id,
                dataset_id=dataset.id,
                certificate_id="CERT-TAMPERED",
                recipient_name="Tampered Candidate",
                output_format="pdf",
                file_path="tampered.pdf",
                status="generated",
                verification_code=test_code,
                verification_token_hash="bad_tampered_hash_that_does_not_match_code",
                verification_status="valid",
            )
            db_session.add(cert)
            await db_session.commit()

        resp = await ac.get(f"/api/v1/verify/{test_code}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["valid"] is False
        assert data["status"] == "invalid"
        assert "integrity check failed" in data["message"].lower()


@pytest.mark.asyncio
async def test_sql_and_script_injection_attempts_safely_handled():
    """Verify that malicious strings and injection attempts in verification code are safely rejected."""
    malicious_inputs = [
        "' OR '1'='1",
        "'; DROP TABLE certificates; --",
        "<script>alert(1)</script>",
        "../../etc/passwd",
        "A" * 500,
        "CF-'; SLEEP(5); --",
    ]

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        for payload in malicious_inputs:
            encoded_payload = urllib.parse.quote(payload, safe="")
            resp = await ac.get(f"/api/v1/verify/{encoded_payload}")
            assert resp.status_code in {200, 404}
            if resp.status_code == 200:
                data = resp.json()
                assert data["valid"] is False
                assert data["status"] in {"not_found", "invalid"}


@pytest.mark.asyncio
async def test_verification_rate_limiting():
    """Verify that excessive public verification requests trigger 429 rate limit."""
    req = Request(
        scope={
            "type": "http",
            "method": "GET",
            "path": "/api/v1/verify/CF-TEST",
            "headers": [(b"host", b"test")],
            "client": ("198.51.100.77", 12345),
        }
    )

    action_key = f"verify_rate_test_{uuid.uuid4().hex}"
    for _ in range(5):
        await check_rate_limit(req, max_requests=5, window_seconds=60, action_key=action_key, force_in_tests=True)

    with pytest.raises(Exception) as exc_info:
        await check_rate_limit(req, max_requests=5, window_seconds=60, action_key=action_key, force_in_tests=True)
    assert exc_info.value.status_code == 429
