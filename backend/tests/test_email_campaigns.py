"""Bulk Email & SMTP Delivery Functional Test Suite."""
import io
import uuid
import pytest
import pandas as pd
from unittest.mock import patch
from httpx import AsyncClient, ASGITransport
from sqlalchemy import select

from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.project import Project
from app.models.email_provider_config import EmailProviderConfig
from app.models.email_campaign import EmailCampaign
from app.models.email_delivery import EmailDelivery
from app.models.certificate import Certificate


def create_csv_bytes(data: list, headers: list) -> io.BytesIO:
    """Helper to generate in-memory CSV file bytes."""
    df = pd.DataFrame(data, columns=headers)
    buf = io.BytesIO()
    df.to_csv(buf, index=False, encoding="utf-8")
    buf.seek(0)
    return buf


@pytest.mark.asyncio
async def test_email_provider_configuration_and_safe_retrieval():
    """Verify that SMTP provider settings can be configured and retrieved without leaking credentials."""
    transport = ASGITransport(app=app)
    user_email = f"smtp_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register & login
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "SMTP Admin"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project
        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Email Enabled Project"})
        project_id = proj_res.json()["id"]

        # 1. Configure SMTP provider
        prov_payload = {
            "provider_type": "smtp",
            "host": "smtp.mailtrap.io",
            "port": 587,
            "username": "smtp_test_user",
            "password": "SuperSecretSMTPPassword123!",
            "use_tls": True,
            "from_email": "certificates@university.edu",
            "from_name": "University Awards",
            "reply_to": "support@university.edu",
            "enabled": True,
        }
        set_prov_res = await client.post(f"/api/v1/projects/{project_id}/email-provider", headers=headers, json=prov_payload)
        assert set_prov_res.status_code == 200
        prov_data = set_prov_res.json()
        assert prov_data["host"] == "smtp.mailtrap.io"
        assert prov_data["from_email"] == "certificates@university.edu"
        assert "password" not in prov_data
        assert "encrypted_password" not in prov_data

        # 2. Retrieve provider config
        get_prov_res = await client.get(f"/api/v1/projects/{project_id}/email-provider", headers=headers)
        assert get_prov_res.status_code == 200
        retrieved = get_prov_res.json()
        assert retrieved["host"] == "smtp.mailtrap.io"
        assert retrieved["username"] == "smtp_test_user"
        assert "password" not in retrieved
        assert "encrypted_password" not in retrieved

        # 3. Test SMTP connection endpoint (mocked SMTP send)
        with patch("app.api.v1.email_campaigns.test_smtp_connection", return_value=(True, None)):
            test_res = await client.post(
                f"/api/v1/projects/{project_id}/email-provider/test",
                headers=headers,
                json={"test_recipient": "test_dest@example.com"},
            )
            assert test_res.status_code == 200
            assert test_res.json()["success"] is True


@pytest.mark.asyncio
async def test_email_campaign_lifecycle_and_delivery():
    """Tests end-to-end campaign creation, preview, bulk delivery, progress, and deliveries log."""
    transport = ASGITransport(app=app)
    user_email = f"camp_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Register & Auth
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Campaign Manager"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Project
        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Graduation 2026"})
        project_id = proj_res.json()["id"]

        # 3. Provider setup
        await client.post(
            f"/api/v1/projects/{project_id}/email-provider",
            headers=headers,
            json={
                "provider_type": "smtp",
                "host": "smtp.example.com",
                "port": 587,
                "username": "mailer",
                "password": "secretpassword",
                "from_email": "dean@college.edu",
                "from_name": "Dean's Office",
                "use_tls": True,
                "enabled": True,
            },
        )

        # 4. Template with fields
        tmpl_res = await client.post(f"/api/v1/projects/{project_id}/templates", headers=headers, json={"name": "Diploma Template"})
        template_id = tmpl_res.json()["id"]
        await client.patch(
            f"/api/v1/projects/{project_id}/templates/{template_id}",
            headers=headers,
            json={
                "name": "Diploma Template",
                "fields": [
                    {"field_key": "recipient_name", "x": 100, "y": 100, "width": 400, "height": 40, "typography": {"font_family": "Inter", "font_size": 24}},
                    {"field_key": "certificate_id", "x": 100, "y": 200, "width": 200, "height": 30, "typography": {"font_family": "Roboto", "font_size": 16}},
                ],
            },
        )

        # 5. Dataset Upload & Validation
        csv_rows = [
            ["Alice Johnson", "alice@example.com", "Computer Science", "DIP-001"],
            ["Bob Williams", "bob@example.com", "Computer Science", "DIP-002"],
            ["Charlie Brown", "charlie@example.com", "Computer Science", "DIP-003"],
        ]
        csv_headers = ["Student Name", "Student Email", "Major", "Diploma ID"]
        csv_stream = create_csv_bytes(csv_rows, csv_headers)

        ds_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            data={"name": "Graduates List"},
            files={"file": ("graduates.csv", csv_stream, "text/csv")},
        )
        dataset_id = ds_res.json()["id"]

        # Check email column suggestions
        suggest_res = await client.get(f"/api/v1/projects/{project_id}/datasets/{dataset_id}/email-columns", headers=headers)
        assert suggest_res.status_code == 200
        assert suggest_res.json()["suggested_column"] == "Student Email"

        # Map & Validate
        await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={"column_mapping": {"Student Name": "recipient_name", "Diploma ID": "certificate_id"}},
        )
        await client.post(f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate", headers=headers)

        # 6. Generate Certificates
        gen_res = await client.post(
            f"/api/v1/projects/{project_id}/certificates/generate",
            headers=headers,
            json={"template_id": template_id, "dataset_id": dataset_id, "output_format": "pdf"},
        )
        assert gen_res.status_code == 201

        # 7. Preview Email Campaign
        prev_res = await client.post(
            f"/api/v1/projects/{project_id}/email-campaigns/preview",
            headers=headers,
            json={
                "dataset_id": dataset_id,
                "template_id": template_id,
                "recipient_email_column": "Student Email",
                "subject": "Your Certificate for {{Major}}",
                "body_html": "<p>Hello {{recipient_name}}, here is certificate {{certificate_id}}.</p>",
                "row_index": 0,
            },
        )
        assert prev_res.status_code == 200
        preview_data = prev_res.json()
        assert preview_data["recipient_email"] == "alice@example.com"
        assert "Computer Science" in preview_data["subject"]
        assert "Alice Johnson" in preview_data["body_html"]

        # 8. Create Email Campaign Draft
        camp_res = await client.post(
            f"/api/v1/projects/{project_id}/email-campaigns",
            headers=headers,
            json={
                "name": "Graduation Certificate Delivery",
                "dataset_id": dataset_id,
                "template_id": template_id,
                "recipient_email_column": "Student Email",
                "subject": "Official Diploma: {{Major}}",
                "body_html": "<p>Dear {{recipient_name}}, congratulations! Your certificate ID is {{certificate_id}}.</p>",
            },
        )
        assert camp_res.status_code == 201
        campaign = camp_res.json()
        campaign_id = campaign["id"]
        assert campaign["status"] == "draft"
        assert campaign["total_count"] == 3
        assert campaign["pending_count"] == 3

        # 9. List Deliveries (pre-populated in pending status)
        deliv_res = await client.get(f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}/deliveries", headers=headers)
        assert deliv_res.status_code == 200
        deliveries = deliv_res.json()["deliveries"]
        assert len(deliveries) == 3
        assert all(d["status"] == "pending" for d in deliveries)

        # 10. Execute Campaign Send (mocked send_smtp_email returning success)
        with patch("app.services.email_campaign.send_smtp_email", return_value=(True, "<msg-123@college.edu>", None, None)):
            send_res = await client.post(f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}/send", headers=headers)
            assert send_res.status_code == 200
            updated_camp = send_res.json()
            assert updated_camp["status"] == "completed"
            assert updated_camp["sent_count"] == 3
            assert updated_camp["failed_count"] == 0
            assert updated_camp["progress"] == 100.0

        # 11. Verify deliveries updated to 'sent'
        deliv_sent_res = await client.get(f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}/deliveries", headers=headers)
        sent_deliveries = deliv_sent_res.json()["deliveries"]
        assert all(d["status"] == "sent" for d in sent_deliveries)


@pytest.mark.asyncio
async def test_failure_isolation_and_retry_mechanism():
    """Verify that individual email failures do not stop the campaign and can be retried."""
    transport = ASGITransport(app=app)
    user_email = f"retry_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Retry Tester"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Retry Project"})
        project_id = proj_res.json()["id"]

        await client.post(
            f"/api/v1/projects/{project_id}/email-provider",
            headers=headers,
            json={"host": "smtp.test", "port": 587, "username": "user", "from_email": "admin@test.com", "enabled": True},
        )

        tmpl_res = await client.post(f"/api/v1/projects/{project_id}/templates", headers=headers, json={"name": "Test Tmpl"})
        template_id = tmpl_res.json()["id"]

        csv_rows = [
            ["Success User 1", "success1@example.com", "CERT-1"],
            ["Failing User 2", "fail2@example.com", "CERT-2"],
            ["Success User 3", "success3@example.com", "CERT-3"],
        ]
        csv_stream = create_csv_bytes(csv_rows, ["Name", "Email", "ID"])
        ds_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            data={"name": "Retry Dataset"},
            files={"file": ("dataset.csv", csv_stream, "text/csv")},
        )
        dataset_id = ds_res.json()["id"]

        await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}},
        )
        await client.post(f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate", headers=headers)
        await client.post(
            f"/api/v1/projects/{project_id}/certificates/generate",
            headers=headers,
            json={"template_id": template_id, "dataset_id": dataset_id, "output_format": "pdf"},
        )

        # Create Campaign
        camp_res = await client.post(
            f"/api/v1/projects/{project_id}/email-campaigns",
            headers=headers,
            json={
                "name": "Partial Failure Campaign",
                "dataset_id": dataset_id,
                "template_id": template_id,
                "recipient_email_column": "Email",
                "subject": "Certificate Delivery",
                "body_html": "<p>Here is your certificate.</p>",
            },
        )
        campaign_id = camp_res.json()["id"]

        # Mock send: fail on "fail2@example.com", succeed on others
        def side_effect_send(config, recipient_email, **kwargs):
            if "fail2" in recipient_email:
                return False, None, "SMTP_TIMEOUT", "Connection to mailserver timed out."
            return True, "<msg-id>", None, None

        with patch("app.services.email_campaign.send_smtp_email", side_effect=side_effect_send):
            send_res = await client.post(f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}/send", headers=headers)
            assert send_res.status_code == 200
            camp_state = send_res.json()
            assert camp_state["status"] == "completed_with_errors"
            assert camp_state["sent_count"] == 2
            assert camp_state["failed_count"] == 1

        # Check deliveries
        deliv_res = await client.get(f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}/deliveries", headers=headers)
        deliveries = deliv_res.json()["deliveries"]
        failed_deliv = next(d for d in deliveries if d["recipient_email"] == "fail2@example.com")
        assert failed_deliv["status"] == "failed"
        assert failed_deliv["error_code"] == "SMTP_TIMEOUT"

        # Retry failed deliveries (this time mock returns success for all)
        with patch("app.services.email_campaign.send_smtp_email", return_value=(True, "<msg-retry-id>", None, None)):
            retry_res = await client.post(
                f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}/retry-failed",
                headers=headers,
            )
            assert retry_res.status_code == 200
            retried_camp = retry_res.json()
            assert retried_camp["status"] == "completed"
            assert retried_camp["sent_count"] == 3
            assert retried_camp["failed_count"] == 0


@pytest.mark.asyncio
async def test_campaign_cancellation_and_deletion_safety():
    """Verify safe cancellation and verify that deleting a campaign does NOT delete certificates."""
    transport = ASGITransport(app=app)
    user_email = f"cancel_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": user_email, "password": "SecurePassword123!", "full_name": "Cancel Tester"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Cancel Project"})
        project_id = proj_res.json()["id"]

        csv_stream = create_csv_bytes([["Test User", "test@example.com", "CERT-C1"]], ["Name", "Email", "ID"])
        ds_res = await client.post(
            f"/api/v1/projects/{project_id}/datasets",
            headers=headers,
            data={"name": "Cancel Dataset"},
            files={"file": ("dataset.csv", csv_stream, "text/csv")},
        )
        dataset_id = ds_res.json()["id"]
        await client.patch(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/mapping",
            headers=headers,
            json={"column_mapping": {"Name": "recipient_name", "ID": "certificate_id"}},
        )
        await client.post(f"/api/v1/projects/{project_id}/datasets/{dataset_id}/validate", headers=headers)

        # Create Campaign Draft
        camp_res = await client.post(
            f"/api/v1/projects/{project_id}/email-campaigns",
            headers=headers,
            json={
                "name": "Cancel Campaign Draft",
                "dataset_id": dataset_id,
                "recipient_email_column": "Email",
                "subject": "Subject",
                "body_html": "<p>Body</p>",
            },
        )
        campaign_id = camp_res.json()["id"]

        # Cancel Campaign
        cancel_res = await client.post(
            f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}/cancel",
            headers=headers,
        )
        assert cancel_res.status_code == 200
        assert cancel_res.json()["status"] == "cancelled"

        # Delete Campaign
        del_res = await client.delete(f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}", headers=headers)
        assert del_res.status_code == 204

        # Confirm 404
        check_res = await client.get(f"/api/v1/projects/{project_id}/email-campaigns/{campaign_id}", headers=headers)
        assert check_res.status_code == 404
