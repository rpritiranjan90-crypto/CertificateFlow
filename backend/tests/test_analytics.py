"""Functional tests for Phase 8 Analytics, Dashboard & Reporting."""
import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.project import Project
from app.models.template import Template
from app.models.template_field import TemplateField
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow
from app.models.certificate import Certificate
from app.models.email_campaign import EmailCampaign
from app.models.email_delivery import EmailDelivery
from app.models.certificate_verification_log import CertificateVerificationLog
from app.models.activity_log import ActivityLog


@pytest.mark.asyncio
async def test_dashboard_summary_and_empty_project_analytics():
    """Verify global dashboard summary and graceful zero handling for empty projects."""
    transport = ASGITransport(app=app)
    user_email = f"analytics_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Register user
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Analytics Admin"},
        )
        assert reg_res.status_code == 201
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Summary when no projects exist
        dash_res = await ac.get("/api/v1/dashboard/summary", headers=headers)
        assert dash_res.status_code == 200
        data = dash_res.json()
        assert data["projects"] == 0
        assert data["certificates"] == 0
        assert data["email_delivery_rate"] == 0.0

        # 2. Create an empty project
        proj_res = await ac.post("/api/v1/projects", headers=headers, json={"name": "Analytics Empty Project"})
        assert proj_res.status_code == 201
        project_id = proj_res.json()["id"]

        # 3. Project analytics for empty project
        proj_an_res = await ac.get(f"/api/v1/projects/{project_id}/analytics", headers=headers)
        assert proj_an_res.status_code == 200
        proj_data = proj_an_res.json()
        assert proj_data["project_name"] == "Analytics Empty Project"
        assert proj_data["summary"]["certificates"] == 0
        assert proj_data["certificates"]["total"] == 0
        assert proj_data["emails"]["delivery_rate"] == 0.0
        assert proj_data["verifications"]["total_attempts"] == 0
        assert proj_data["datasets"]["total"] == 0


@pytest.mark.asyncio
async def test_project_analytics_full_suite_and_sub_endpoints():
    """Verify aggregated metrics for certificates, emails, verifications, and datasets."""
    transport = ASGITransport(app=app)
    user_email = f"analytics_full_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Data Analyst"},
        )
        assert reg_res.status_code == 201
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await ac.post("/api/v1/projects", headers=headers, json={"name": "Full Metrics Project"})
        assert proj_res.status_code == 201
        project_id = uuid.UUID(proj_res.json()["id"])

        # Populate database with certificates, campaigns, deliveries, verifications
        async with AsyncSessionLocal() as db_session:
            # Template
            template = Template(
                project_id=project_id,
                name="Analytics Certificate Template",
                background_image_path="dummy_bg.png",
                background_width=1200,
                background_height=800,
            )
            # Dataset
            dataset = Dataset(
                project_id=project_id,
                name="attendees.csv",
                original_filename="attendees.csv",
                file_path="dummy.csv",
                file_type="csv",
                row_count=2,
                column_count=2,
                status="validated",
                headers=["Name", "Email"],
                column_mapping={"Name": "recipient_name", "Email": "recipient_email"},
                validation_summary={"total": 2, "valid": 2, "errors": 0},
            )
            db_session.add_all([template, dataset])
            await db_session.commit()
            await db_session.refresh(template)
            await db_session.refresh(dataset)

            # 2 Certificates (1 valid, 1 revoked)
            code1 = f"CF-AN1{uuid.uuid4().hex[:10].upper()}"
            code2 = f"CF-AN2{uuid.uuid4().hex[:10].upper()}"
            cert1 = Certificate(
                project_id=project_id,
                template_id=template.id,
                dataset_id=dataset.id,
                certificate_id="CERT-AN-01",
                recipient_name="Grace Hopper",
                output_format="png",
                file_path="cert1.png",
                status="generated",
                verification_code=code1,
                verification_token_hash="hash1",
                verification_status="valid",
            )
            cert2 = Certificate(
                project_id=project_id,
                template_id=template.id,
                dataset_id=dataset.id,
                certificate_id="CERT-AN-02",
                recipient_name="Alan Turing",
                output_format="pdf",
                file_path="cert2.pdf",
                status="generated",
                verification_code=code2,
                verification_token_hash="hash2",
                verification_status="revoked",
                revocation_reason="Invalid credentials",
            )
            db_session.add_all([cert1, cert2])
            await db_session.commit()
            await db_session.refresh(cert1)
            await db_session.refresh(cert2)

            # Email Campaign & Deliveries (2 sent, 1 failed -> 66.67% rate)
            camp = EmailCampaign(
                project_id=project_id,
                dataset_id=dataset.id,
                name="Graduation Dispatch",
                subject="Your Certificate",
                body_html="<p>Congrats</p>",
                recipient_email_column="Email",
                status="completed",
                total_count=3,
                sent_count=2,
                failed_count=1,
            )
            db_session.add(camp)
            await db_session.commit()
            await db_session.refresh(camp)

            del1 = EmailDelivery(
                campaign_id=camp.id,
                recipient_name="Grace Hopper",
                recipient_email="grace@example.com",
                subject="Your Certificate",
                certificate_id=cert1.id,
                status="sent",
                attempt_count=1,
            )
            del2 = EmailDelivery(
                campaign_id=camp.id,
                recipient_name="Alan Turing",
                recipient_email="alan@example.com",
                subject="Your Certificate",
                certificate_id=cert2.id,
                status="sent",
                attempt_count=1,
            )
            del3 = EmailDelivery(
                campaign_id=camp.id,
                recipient_name="Bad User",
                recipient_email="invalid@example.com",
                subject="Your Certificate",
                status="failed",
                attempt_count=3,
                error_code="SMTP_REJECTED",
                error_message="Recipient mailbox unavailable",
            )
            db_session.add_all([del1, del2, del3])

            # Verification Logs (1 valid, 1 revoked, 1 not_found)
            vlog1 = CertificateVerificationLog(
                certificate_id=cert1.id,
                project_id=project_id,
                verification_code_entered=code1,
                verification_result="valid",
                verification_method="qr",
            )
            vlog2 = CertificateVerificationLog(
                certificate_id=cert2.id,
                project_id=project_id,
                verification_code_entered=code2,
                verification_result="revoked",
                verification_method="manual",
            )
            vlog3 = CertificateVerificationLog(
                certificate_id=None,
                project_id=project_id,
                verification_code_entered="CF-BADFAKECODE99",
                verification_result="not_found",
                verification_method="manual",
            )
            db_session.add_all([vlog1, vlog2, vlog3])
            await db_session.commit()

        # 1. Test Project Analytics
        res = await ac.get(f"/api/v1/projects/{project_id}/analytics", headers=headers)
        assert res.status_code == 200
        body = res.json()
        assert body["summary"]["certificates"] == 2
        assert body["summary"]["valid_certificates"] == 1
        assert body["summary"]["revoked_certificates"] == 1
        assert body["certificates"]["total"] == 2
        assert body["emails"]["sent"] == 2
        assert body["emails"]["failed"] == 1
        assert body["emails"]["delivery_rate"] == 66.67
        assert body["verifications"]["total_attempts"] == 3
        assert body["verifications"]["valid"] == 1
        assert body["verifications"]["revoked"] == 1
        assert body["verifications"]["not_found"] == 1

        # 2. Test Sub-endpoints
        res_c = await ac.get(f"/api/v1/projects/{project_id}/analytics/certificates", headers=headers)
        assert res_c.status_code == 200
        assert res_c.json()["total"] == 2

        res_e = await ac.get(f"/api/v1/projects/{project_id}/analytics/emails", headers=headers)
        assert res_e.status_code == 200
        assert res_e.json()["sent"] == 2

        res_v = await ac.get(f"/api/v1/projects/{project_id}/analytics/verifications", headers=headers)
        assert res_v.status_code == 200
        assert res_v.json()["total_attempts"] == 3


@pytest.mark.asyncio
async def test_time_series_trends_and_intervals():
    """Verify time-series points generation across daily, weekly, and monthly intervals."""
    transport = ASGITransport(app=app)
    user_email = f"trend_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Trend Tester"},
        )
        assert reg_res.status_code == 201
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Test daily interval
        res_d = await ac.get("/api/v1/dashboard/certificates/trend?interval=daily", headers=headers)
        assert res_d.status_code == 200
        data_d = res_d.json()
        assert data_d["metric"] == "certificates"
        assert "points" in data_d
        assert isinstance(data_d["points"], list)

        # Test weekly interval
        res_w = await ac.get("/api/v1/dashboard/emails/trend?interval=weekly", headers=headers)
        assert res_w.status_code == 200
        data_w = res_w.json()
        assert data_w["metric"] == "emails"

        # Test monthly interval
        res_m = await ac.get("/api/v1/dashboard/verifications/trend?interval=monthly", headers=headers)
        assert res_m.status_code == 200
        data_m = res_m.json()
        assert data_m["metric"] == "verifications"


@pytest.mark.asyncio
async def test_recent_activity_pagination_and_audit_logging():
    """Verify ActivityLog creation, filtering, and pagination."""
    transport = ASGITransport(app=app)
    user_email = f"act_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Activity Tester"},
        )
        assert reg_res.status_code == 201
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await ac.post("/api/v1/projects", headers=headers, json={"name": "Activity Project"})
        assert proj_res.status_code == 201
        project_id = uuid.UUID(proj_res.json()["id"])

        async with AsyncSessionLocal() as db_session:
            # Add explicit ActivityLog records
            for i in range(5):
                log = ActivityLog(
                    user_id=None,
                    project_id=project_id,
                    action=f"ACTION_TEST_{i}",
                    entity_type="test",
                    description=f"Test audit log entry #{i}",
                )
                db_session.add(log)
            await db_session.commit()

        # Fetch global activity
        act_res = await ac.get("/api/v1/dashboard/activity?page=1&page_size=3", headers=headers)
        assert act_res.status_code == 200
        act_data = act_res.json()
        assert len(act_data["items"]) == 3
        assert act_data["total"] >= 5
        assert act_data["page"] == 1
        assert act_data["page_size"] == 3

        # Fetch project-scoped activity
        p_act_res = await ac.get(f"/api/v1/projects/{project_id}/analytics/activity?page=1&page_size=10", headers=headers)
        assert p_act_res.status_code == 200
        p_act_data = p_act_res.json()
        assert len(p_act_data["items"]) == 5


@pytest.mark.asyncio
async def test_csv_report_generation_for_all_types():
    """Verify CSV report generation and proper CSV content-type headers."""
    transport = ASGITransport(app=app)
    user_email = f"report_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        reg_res = await ac.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Report Tester"},
        )
        assert reg_res.status_code == 201
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await ac.post("/api/v1/projects", headers=headers, json={"name": "Report Export Project"})
        assert proj_res.status_code == 201
        project_id = uuid.UUID(proj_res.json()["id"])

        # Populate sample data
        async with AsyncSessionLocal() as db_session:
            tmpl = Template(
                project_id=project_id,
                name="Report Template",
                background_image_path="dummy.png",
                background_width=800,
                background_height=600,
            )
            dataset = Dataset(
                project_id=project_id,
                name="report_ds.csv",
                original_filename="report_ds.csv",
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

            code = f"CF-REP{uuid.uuid4().hex[:10].upper()}"
            cert = Certificate(
                project_id=project_id,
                template_id=tmpl.id,
                dataset_id=dataset.id,
                certificate_id="CERT-REP-01",
                recipient_name="Report Candidate",
                output_format="png",
                file_path="dummy.png",
                status="generated",
                verification_code=code,
                verification_token_hash="hash",
                verification_status="valid",
            )
            db_session.add(cert)
            await db_session.commit()
            await db_session.refresh(cert)

            camp = EmailCampaign(
                project_id=project_id,
                dataset_id=dataset.id,
                name="Report Campaign",
                subject="Test Subject",
                body_html="<p>Body</p>",
                recipient_email_column="Email",
                status="completed",
                total_count=1,
            )
            db_session.add(camp)
            await db_session.commit()
            await db_session.refresh(camp)

            deliv = EmailDelivery(
                campaign_id=camp.id,
                recipient_name="Report Candidate",
                recipient_email="candidate@example.com",
                subject="Test Subject",
                certificate_id=cert.id,
                status="sent",
                attempt_count=1,
            )
            vlog = CertificateVerificationLog(
                certificate_id=cert.id,
                project_id=project_id,
                verification_code_entered=code,
                verification_result="valid",
                verification_method="manual",
            )
            db_session.add_all([deliv, vlog])
            await db_session.commit()

        # 1. Certificate Report CSV
        res_c = await ac.get(f"/api/v1/projects/{project_id}/reports/certificates", headers=headers)
        assert res_c.status_code == 200
        assert "text/csv" in res_c.headers["Content-Type"]
        assert "attachment" in res_c.headers["Content-Disposition"]
        csv_text_c = res_c.text
        assert "Certificate ID,Recipient Name,Course Name" in csv_text_c
        assert "CERT-REP-01,Report Candidate" in csv_text_c

        # 2. Email Delivery Report CSV
        res_e = await ac.get(f"/api/v1/projects/{project_id}/reports/email-deliveries", headers=headers)
        assert res_e.status_code == 200
        assert "text/csv" in res_e.headers["Content-Type"]
        csv_text_e = res_e.text
        assert "Campaign Name,Recipient Name,Recipient Email" in csv_text_e
        assert "candidate@example.com" in csv_text_e

        # 3. Verification Report CSV
        res_v = await ac.get(f"/api/v1/projects/{project_id}/reports/verifications", headers=headers)
        assert res_v.status_code == 200
        assert "text/csv" in res_v.headers["Content-Type"]
        csv_text_v = res_v.text
        assert "Verification Code Entered,Verification Result" in csv_text_v
        assert "CERT-REP-01" in csv_text_v
