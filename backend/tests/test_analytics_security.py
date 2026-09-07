"""Security and IDOR isolation tests for Phase 8 Analytics, Dashboard & Reporting."""
import uuid
from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.project import Project
from app.models.dataset import Dataset
from app.models.template import Template
from app.models.certificate import Certificate
from app.models.email_provider_config import EmailProviderConfig
from app.models.email_campaign import EmailCampaign
from app.models.email_delivery import EmailDelivery
from app.models.certificate_verification_log import CertificateVerificationLog


@pytest.mark.asyncio
async def test_unauthenticated_dashboard_and_analytics_access_rejected():
    """Verify that all analytics and reporting endpoints reject unauthenticated requests."""
    transport = ASGITransport(app=app)
    fake_id = uuid.uuid4()

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Global dashboard endpoints
        assert (await ac.get("/api/v1/dashboard/summary")).status_code == 401
        assert (await ac.get("/api/v1/dashboard/activity")).status_code == 401
        assert (await ac.get("/api/v1/dashboard/certificates/trend")).status_code == 401
        assert (await ac.get("/api/v1/dashboard/emails/trend")).status_code == 401
        assert (await ac.get("/api/v1/dashboard/verifications/trend")).status_code == 401

        # Project-scoped analytics endpoints
        assert (await ac.get(f"/api/v1/projects/{fake_id}/analytics")).status_code == 401
        assert (await ac.get(f"/api/v1/projects/{fake_id}/analytics/certificates")).status_code == 401
        assert (await ac.get(f"/api/v1/projects/{fake_id}/analytics/emails")).status_code == 401
        assert (await ac.get(f"/api/v1/projects/{fake_id}/analytics/verifications")).status_code == 401
        assert (await ac.get(f"/api/v1/projects/{fake_id}/analytics/activity")).status_code == 401

        # Report export endpoints
        assert (await ac.get(f"/api/v1/projects/{fake_id}/reports/certificates")).status_code == 401
        assert (await ac.get(f"/api/v1/projects/{fake_id}/reports/email-deliveries")).status_code == 401
        assert (await ac.get(f"/api/v1/projects/{fake_id}/reports/verifications")).status_code == 401


@pytest.mark.asyncio
async def test_cross_user_project_analytics_and_report_idor_protection():
    """Verify strict multi-tenant IDOR isolation: User B cannot access User A's analytics or export reports."""
    transport = ASGITransport(app=app)
    user_a_email = f"user_a_{uuid.uuid4().hex[:8]}@example.com"
    user_b_email = f"user_b_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Register User A & create Project A
        reg_a = await ac.post("/api/v1/auth/register", json={"email": user_a_email, "password": "Password123!", "full_name": "User A"})
        token_a = reg_a.json()["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        proj_a = await ac.post("/api/v1/projects", headers=headers_a, json={"name": "User A Project"})
        project_a_id = proj_a.json()["id"]

        # Register User B
        reg_b = await ac.post("/api/v1/auth/register", json={"email": user_b_email, "password": "Password123!", "full_name": "User B"})
        token_b = reg_b.json()["access_token"]
        headers_b = {"Authorization": f"Bearer {token_b}"}

        # 1. User B tries to view User A's project analytics -> 404
        assert (await ac.get(f"/api/v1/projects/{project_a_id}/analytics", headers=headers_b)).status_code == 404
        assert (await ac.get(f"/api/v1/projects/{project_a_id}/analytics/certificates", headers=headers_b)).status_code == 404
        assert (await ac.get(f"/api/v1/projects/{project_a_id}/analytics/emails", headers=headers_b)).status_code == 404
        assert (await ac.get(f"/api/v1/projects/{project_a_id}/analytics/verifications", headers=headers_b)).status_code == 404
        assert (await ac.get(f"/api/v1/projects/{project_a_id}/analytics/activity", headers=headers_b)).status_code == 404

        # 2. User B tries to export User A's reports -> 404
        assert (await ac.get(f"/api/v1/projects/{project_a_id}/reports/certificates", headers=headers_b)).status_code == 404
        assert (await ac.get(f"/api/v1/projects/{project_a_id}/reports/email-deliveries", headers=headers_b)).status_code == 404
        assert (await ac.get(f"/api/v1/projects/{project_a_id}/reports/verifications", headers=headers_b)).status_code == 404


@pytest.mark.asyncio
async def test_sensitive_credentials_and_hashes_never_leaked():
    """Verify that SMTP passwords, verification hashes, or internal database secrets are never exposed."""
    transport = ASGITransport(app=app)
    user_email = f"leak_test_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        reg = await ac.post("/api/v1/auth/register", json={"email": user_email, "password": "Password123!", "full_name": "Leak Auditor"})
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj = await ac.post("/api/v1/projects", headers=headers, json={"name": "Leak Check Project"})
        project_id = uuid.UUID(proj.json()["id"])

        secret_hash = "super_secret_verification_token_hash_value"
        secret_smtp_pass = "top_secret_smtp_password_xyz"

        async with AsyncSessionLocal() as db_session:
            tmpl = Template(
                project_id=project_id,
                name="Tmpl",
                background_image_path="internal/storage/sensitive_path.png",
                background_width=800,
                background_height=600,
            )
            dataset = Dataset(
                project_id=project_id,
                name="sec_ds.csv",
                original_filename="sec_ds.csv",
                file_path="dummy.csv",
                file_type="csv",
                row_count=1,
                column_count=2,
                status="validated",
                headers=["Name", "Email"],
                column_mapping={"Name": "recipient_name", "Email": "recipient_email"},
                validation_summary={"total": 1, "valid": 1, "errors": 0},
            )
            db_session.add_all([tmpl, dataset])
            await db_session.commit()
            await db_session.refresh(tmpl)
            await db_session.refresh(dataset)

            code = f"CF-LEAK{uuid.uuid4().hex[:10].upper()}"
            cert = Certificate(
                project_id=project_id,
                template_id=tmpl.id,
                dataset_id=dataset.id,
                certificate_id="CERT-SECRET-01",
                recipient_name="=cmd|' /C calc'!A0",  # Formula injection attempt
                output_format="png",
                file_path="storage/certs/cert_leak.png",
                status="generated",
                verification_code=code,
                verification_token_hash=secret_hash,
                verification_status="valid",
            )
            cfg = EmailProviderConfig(
                project_id=project_id,
                host="smtp.example.com",
                port=587,
                username="user@example.com",
                encrypted_password=secret_smtp_pass,
                from_email="noreply@example.com",
            )
            camp = EmailCampaign(
                project_id=project_id,
                dataset_id=dataset.id,
                name="Secret Campaign",
                subject="Subj",
                body_html="<p>Body</p>",
                recipient_email_column="Email",
                status="completed",
                total_count=1,
            )
            db_session.add_all([cert, cfg, camp])
            await db_session.commit()
            await db_session.refresh(camp)

            deliv = EmailDelivery(
                campaign_id=camp.id,
                recipient_name="=cmd|' /C calc'!A0",
                recipient_email="test@example.com",
                subject="Subj",
                certificate_id=cert.id,
                status="sent",
                attempt_count=1,
            )
            vlog = CertificateVerificationLog(
                certificate_id=cert.id,
                project_id=project_id,
                verification_code_entered=code,
                verification_result="valid",
                verification_method="qr",
            )
            db_session.add_all([deliv, vlog])
            await db_session.commit()

        # Check JSON analytics responses
        an_resp = await ac.get(f"/api/v1/projects/{project_id}/analytics", headers=headers)
        an_text = an_resp.text
        assert secret_hash not in an_text
        assert secret_smtp_pass not in an_text
        assert "storage/certs" not in an_text

        # Check CSV reports
        csv_c = (await ac.get(f"/api/v1/projects/{project_id}/reports/certificates", headers=headers)).text
        assert secret_hash not in csv_c
        assert "storage/certs" not in csv_c
        # Formula injection sanitization check: formula should be escaped with leading single quote
        assert "'=cmd|" in csv_c

        csv_e = (await ac.get(f"/api/v1/projects/{project_id}/reports/email-deliveries", headers=headers)).text
        assert secret_smtp_pass not in csv_e
        assert "'=cmd|" in csv_e

        csv_v = (await ac.get(f"/api/v1/projects/{project_id}/reports/verifications", headers=headers)).text
        assert secret_hash not in csv_v


@pytest.mark.asyncio
async def test_date_range_validation_bounds():
    """Verify that invalid date ranges (start > end or > 366 days) return 400 Bad Request."""
    transport = ASGITransport(app=app)
    user_email = f"date_val_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        reg = await ac.post("/api/v1/auth/register", json={"email": user_email, "password": "Password123!", "full_name": "Date Auditor"})
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        now = datetime.now(timezone.utc)
        future = now + timedelta(days=10)
        past = now - timedelta(days=400)

        # 1. start_date > end_date
        res_inv = await ac.get(
            f"/api/v1/dashboard/certificates/trend?start_date={future.strftime('%Y-%m-%dT%H:%M:%SZ')}&end_date={now.strftime('%Y-%m-%dT%H:%M:%SZ')}",
            headers=headers,
        )
        assert res_inv.status_code == 400
        assert "start_date cannot be greater than end_date" in res_inv.json()["detail"].lower()

        # 2. Date range > 366 days
        res_large = await ac.get(
            f"/api/v1/dashboard/certificates/trend?start_date={past.strftime('%Y-%m-%dT%H:%M:%SZ')}&end_date={now.strftime('%Y-%m-%dT%H:%M:%SZ')}",
            headers=headers,
        )
        assert res_large.status_code == 400
        assert "366 days" in res_large.json()["detail"]
