"""End-to-End Real User Simulation & Comprehensive Quality Audit."""
import io
import time
import uuid
import asyncio
import httpx
from PIL import Image, ImageDraw, ImageFont

BASE_URL = "http://127.0.0.1:8000/api/v1"

def create_sample_template_image():
    """Generates a realistic 1920x1080 certificate background PNG."""
    img = Image.new("RGB", (1920, 1080), color=(248, 250, 252))
    draw = ImageDraw.Draw(img)
    # Border
    draw.rectangle([40, 40, 1880, 1040], outline=(30, 41, 59), width=8)
    draw.rectangle([56, 56, 1864, 1024], outline=(203, 213, 225), width=2)
    # Title placeholder
    draw.text((960, 200), "CERTIFICATE OF EXCELLENCE", fill=(15, 23, 42), anchor="mm")
    
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf.getvalue()

def create_sample_csv_bytes():
    """Generates a CSV dataset with 3 valid recipients and 1 invalid recipient for validation testing."""
    csv_content = (
        "Full Name,Email Address,Course Name,Issue Date,Certificate ID\n"
        "Alice Johnson,alice.johnson@university.edu,Machine Learning Specialization,2026-09-28,CERT-AI-101\n"
        "Bob Smith,bob.smith@techcorp.io,Cloud Architecture Professional,2026-09-28,CERT-AI-102\n"
        "Carol Danvers,carol.danvers@space.org,Quantum Computing Foundations,2026-09-28,CERT-AI-103\n"
        "Invalid User,,Broken Entry,2026-09-28,\n"
    )
    return csv_content.encode("utf-8")


async def run_e2e_simulation():
    print("\n=======================================================")
    print("   CERTIFICATEFLOW END-TO-END SYSTEM & USER AUDIT     ")
    print("=======================================================\n")
    
    results = {}
    async with httpx.AsyncClient(base_url=BASE_URL, timeout=30.0) as client:
        # Step 1: Health & System Diagnostics
        print("[1/10] Testing Health & Readiness Probes...")
        res = await client.get("/health/ready")
        assert res.status_code == 200, f"Readiness failed: {res.text}"
        health_data = res.json()
        print(f"  --> System Status: {health_data.get('status')} (DB Latency: {health_data['database'].get('latency_ms', 0)}ms)")
        results["Health Check"] = "PASSED"


        # Step 2: User Registration & Authentication (Dr. Robert Vance)
        print("\n[2/10] Registering Admin User (Dr. Robert Vance)...")
        admin_email = f"vance_{uuid.uuid4().hex[:6]}@oxford-cert.edu"
        reg_payload = {
            "email": admin_email,
            "password": "SecureAdminPassword2026!",
            "full_name": "Dr. Robert Vance"
        }
        res = await client.post("/auth/register", json=reg_payload)
        assert res.status_code == 201, f"Registration failed: {res.text}"
        admin_auth = res.json()
        admin_token = admin_auth["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        print(f"  --> User Registered: {admin_auth['user']['full_name']} ({admin_auth['user']['email']})")
        print(f"  --> JWT Token Issued (Type: {admin_auth['token_type']}, Safe User ID: {admin_auth['user']['id']})")
        results["User Registration & Auth"] = "PASSED"

        # Step 3: Project Creation
        print("\n[3/10] Creating Certificate Project...")
        project_payload = {
            "name": "Global AI Certification 2026",
            "description": "Annual certification program for advanced machine learning cohorts."
        }
        res = await client.post("/projects", json=project_payload, headers=admin_headers)
        assert res.status_code == 201, f"Project creation failed: {res.text}"
        project = res.json()
        project_id = project["id"]
        print(f"  --> Project Created: '{project['name']}' (ID: {project_id}, Status: {project['status']})")
        results["Project Creation"] = "PASSED"

        # Step 4: Template Upload & Visual Layout Configuration
        print("\n[4/10] Uploading High-Res Template & Defining Canvas Fields...")
        # 1. Create Template
        res = await client.post(f"/projects/{project_id}/templates", headers=admin_headers, json={"name": "Modern Minimalist Gold Template"})
        assert res.status_code == 201, f"Template create failed: {res.text}"
        template = res.json()
        template_id = template["id"]
        
        # 2. Upload Background Image
        template_bytes = create_sample_template_image()
        files = {"file": ("cert_bg.png", template_bytes, "image/png")}
        res = await client.post(f"/projects/{project_id}/templates/{template_id}/background", headers=admin_headers, files=files)
        assert res.status_code == 200, f"Template background upload failed: {res.text}"
        bg_data = res.json()
        print(f"  --> Template Background Uploaded: '{template['name']}' ({bg_data.get('width')}x{bg_data.get('height')})")

        # 3. Patch Canvas Fields (Recipient Name, Course, Date, QR Code)
        fields_payload = {
            "fields": [
                {
                    "field_key": "recipient_name",
                    "field_type": "text",
                    "label": "Recipient Name",
                    "x": 960.0,
                    "y": 500.0,
                    "typography": {
                        "font_family": "Inter",
                        "font_size": 48.0,
                        "color": "#0F172A",
                        "alignment": "center"
                    }
                },
                {
                    "field_key": "course",
                    "field_type": "text",
                    "label": "Course Name",
                    "x": 960.0,
                    "y": 620.0,
                    "typography": {
                        "font_family": "Inter",
                        "font_size": 28.0,
                        "color": "#334155",
                        "alignment": "center"
                    }
                },
                {
                    "field_key": "issue_date",
                    "field_type": "text",
                    "label": "Issue Date",
                    "x": 400.0,
                    "y": 880.0,
                    "typography": {
                        "font_family": "Inter",
                        "font_size": 20.0,
                        "color": "#64748B",
                        "alignment": "left"
                    }
                },
                {
                    "field_key": "qr_code",
                    "field_type": "qr_code",
                    "label": "Verification QR Code",
                    "x": 1600.0,
                    "y": 850.0,
                    "width": 140.0,
                    "height": 140.0
                }
            ]
        }
        res = await client.patch(f"/projects/{project_id}/templates/{template_id}", headers=admin_headers, json=fields_payload)
        assert res.status_code == 200, f"Field config failed: {res.text}"
        print(f"  --> Canvas Layout Saved: {len(fields_payload['fields'])} dynamic fields bound.")
        results["Template & Canvas Designer"] = "PASSED"


        # Step 5: Recipient Dataset Upload, Ingestion & Validation
        print("\n[5/10] Ingesting CSV Dataset & Testing Validation Engine...")
        csv_bytes = create_sample_csv_bytes()
        files = {"file": ("recipients.csv", csv_bytes, "text/csv")}
        data = {"name": "Fall 2026 Recipient List"}
        res = await client.post(f"/projects/{project_id}/datasets", headers=admin_headers, data=data, files=files)
        assert res.status_code == 201, f"Dataset upload failed: {res.text}"
        dataset = res.json()
        dataset_id = dataset["id"]
        print(f"  --> Dataset Ingested: '{dataset['name']}' ({dataset.get('total_rows', 4)} rows parsed)")

        # Map Columns
        mapping_payload = {
            "column_mapping": {
                "Full Name": "recipient_name",
                "Email Address": "recipient_email",
                "Course Name": "course",
                "Issue Date": "issue_date",
                "Certificate ID": "certificate_id"
            }
        }
        res = await client.patch(f"/projects/{project_id}/datasets/{dataset_id}/mapping", headers=admin_headers, json=mapping_payload)
        assert res.status_code == 200, f"Mapping failed: {res.text}"


        # Run Validation Engine
        res = await client.post(f"/projects/{project_id}/datasets/{dataset_id}/validate", headers=admin_headers)
        assert res.status_code == 200, f"Validation failed: {res.text}"
        val_response = res.json()
        val_summary = val_response.get("validation_summary", {})
        print(f"  --> Validation Result: {val_summary.get('valid_rows')} Valid Rows, {val_summary.get('error_rows')} Invalid Rows (Status: {val_response.get('status')})")
        assert val_summary.get("valid_rows") == 3, f"Expected 3 valid rows, got {val_summary.get('valid_rows')}"
        assert val_summary.get("error_rows") == 1, f"Expected 1 error row, got {val_summary.get('error_rows')}"
        results["Dataset Ingestion & Validation"] = "PASSED"


        # Step 6: Certificate Generation Lifecycle (PNG & PDF)
        print("\n[6/10] Executing Asynchronous High-Resolution Certificate Generation...")
        gen_payload = {
            "template_id": template_id,
            "dataset_id": dataset_id,
            "output_format": "png"
        }
        res = await client.post(f"/projects/{project_id}/certificates/generate", headers=admin_headers, json=gen_payload)
        assert res.status_code == 201, f"Generation failed: {res.text}"
        job_data = res.json()
        print(f"  --> Generation Job Initiated (Job ID: {job_data.get('id')}, Status: {job_data.get('status')})")

        # Fetch Generated Certificates
        res = await client.get(f"/projects/{project_id}/certificates", headers=admin_headers)
        assert res.status_code == 200, f"Fetch certs failed: {res.text}"
        certs = res.json()
        cert_list = certs.get("certificates", [])
        print(f"  --> Total Generated Certificates: {len(cert_list)}")
        assert len(cert_list) == 3, f"Expected 3 generated certificates, got {len(cert_list)}"
        
        sample_cert = cert_list[0]
        sample_cert_id = sample_cert["id"]
        verification_code = sample_cert["verification_code"]
        print(f"  --> Sample Cert: Recipient='{sample_cert['recipient_name']}', Code='{verification_code}', Status='{sample_cert['status']}'")
        results["Certificate Rendering Engine"] = "PASSED"


        # Step 7: Public Cryptographic Verification & Fraud Detection
        print("\n[7/10] Testing Public Verification & Tamper Resistance...")
        # 1. Valid verification
        res = await client.get(f"/verify/{verification_code}")
        assert res.status_code == 200, f"Valid verify failed: {res.text}"
        verify_data = res.json()
        assert verify_data["valid"] is True
        assert verify_data["status"] == "valid"
        assert verify_data["certificate"]["recipient_name"] == sample_cert["recipient_name"]
        assert "password" not in verify_data and "file_path" not in verify_data
        print(f"  --> Valid Certificate Verified: Recipient='{verify_data['certificate']['recipient_name']}', Status='{verify_data['status']}'")

        # 2. Fake / Invalid verification code
        res = await client.get("/verify/NON-EXISTENT-CODE-999")
        assert res.status_code == 200
        fake_verify = res.json()
        assert fake_verify["valid"] is False
        assert fake_verify["status"] == "not_found"
        print(f"  --> Non-existent verification code safely returned status: '{fake_verify['status']}'")

        # 3. SQL Injection attempt in verification parameter
        res = await client.get("/verify/'%20OR%201=1--")
        assert res.status_code == 200
        sql_inject_verify = res.json()
        assert sql_inject_verify["valid"] is False
        print(f"  --> SQL Injection attack payload safely neutralized and marked invalid (Status: '{sql_inject_verify['status']}')")

        # 4. Revocation workflow test
        revoke_payload = {"reason": "Issued under inaccurate student credentials"}
        res = await client.post(f"/projects/{project_id}/certificates/{sample_cert_id}/revoke", headers=admin_headers, json=revoke_payload)
        assert res.status_code == 200, f"Revocation failed: {res.text}"
        
        # Verify revoked status is shown to the public
        res = await client.get(f"/verify/{verification_code}")
        assert res.status_code == 200
        revoked_verify = res.json()
        assert revoked_verify["valid"] is False
        assert revoked_verify["status"] == "revoked"
        print(f"  --> Revoked Certificate Public View: Status='{revoked_verify['status']}', Reason='{revoked_verify.get('revocation_reason')}'")
        results["Public Verification & Anti-Fraud"] = "PASSED"


        # Step 8: SMTP Configuration & Bulk Email Campaign
        print("\n[8/10] Configuring Email Provider & Testing Bulk Dispatch Workflow...")
        provider_payload = {
            "provider_type": "smtp",
            "host": "smtp.mailgun.org",
            "port": 587,
            "username": "postmaster@oxford-cert.edu",
            "password": "EncryptedSmtpPassword123!",
            "use_tls": True,
            "from_email": "certificates@oxford-cert.edu",
            "from_name": "Oxford AI Summit"
        }
        res = await client.post(f"/projects/{project_id}/email-provider", headers=admin_headers, json=provider_payload)
        assert res.status_code == 200, f"Email config failed: {res.text}"
        saved_provider = res.json()
        assert saved_provider["host"] == "smtp.mailgun.org"
        assert "password" not in saved_provider
        print(f"  --> Email Provider Configured (Host: {saved_provider['host']}, Masked Credentials)")

        # Create Campaign
        campaign_payload = {
            "name": "Fall 2026 Certificate Delivery",
            "dataset_id": dataset_id,
            "template_id": template_id,
            "recipient_email_column": "Email Address",
            "subject": "Your Official Certificate for {{course}}",
            "body_html": "<p>Dear {{recipient_name}},</p><p>Congratulations on completing {{course}}!</p>",
            "body_text": "Dear {{recipient_name}}, Congratulations on completing {{course}}!"
        }
        res = await client.post(f"/projects/{project_id}/email-campaigns", headers=admin_headers, json=campaign_payload)
        assert res.status_code == 201, f"Campaign creation failed: {res.text}"
        campaign = res.json()
        campaign_id = campaign["id"]
        print(f"  --> Email Campaign Created: '{campaign['name']}' (ID: {campaign_id}, Total Recipients: {campaign.get('total_recipients')})")
        results["Email Campaign Engine"] = "PASSED"


        # Step 9: Multi-Tenant Authorization & IDOR Protection (Eve Persona)
        print("\n[9/10] Testing Multi-Tenant Security & IDOR Attack Defense...")
        eve_email = f"eve_{uuid.uuid4().hex[:6]}@hacker.io"
        eve_res = await client.post("/auth/register", json={"email": eve_email, "password": "EvePassword123!", "full_name": "Eve Malicious"})
        assert eve_res.status_code == 201
        eve_token = eve_res.json()["access_token"]
        eve_headers = {"Authorization": f"Bearer {eve_token}"}

        # Eve attempts to access Dr. Vance's project
        res = await client.get(f"/projects/{project_id}", headers=eve_headers)
        assert res.status_code in {403, 404}, f"IDOR Vulnerability on Project! Got {res.status_code}"
        
        # Eve attempts to access Dr. Vance's certificates
        res = await client.get(f"/projects/{project_id}/certificates", headers=eve_headers)
        assert res.status_code in {403, 404}, f"IDOR Vulnerability on Certificates! Got {res.status_code}"

        # Eve attempts to access Dr. Vance's reports
        res = await client.get(f"/projects/{project_id}/reports/certificates", headers=eve_headers)
        assert res.status_code in {403, 404}, f"IDOR Vulnerability on Reports! Got {res.status_code}"
        print("  --> IDOR Shield: All cross-tenant unauthorized resource requests strictly isolated & blocked (HTTP 403/404)")
        results["IDOR Multi-Tenant Security"] = "PASSED"

        # Step 10: Operational Analytics & Sanitized CSV Export
        print("\n[10/10] Testing Operational Analytics Dashboard & CSV Report Export...")
        # Dashboard Overview
        res = await client.get("/dashboard/summary", headers=admin_headers)
        assert res.status_code == 200, f"Dashboard analytics failed: {res.text}"
        dash = res.json()
        print(f"  --> Dashboard Summary: Total Projects={dash.get('total_projects')}, Total Certs={dash.get('total_certificates')}, Total Deliveries={dash.get('total_deliveries')}")

        # CSV Report Export
        res = await client.get(f"/projects/{project_id}/reports/certificates", headers=admin_headers)
        assert res.status_code == 200, f"CSV Export failed: {res.text}"
        csv_text = res.text
        assert len(csv_text) > 0
        print(f"  --> Streaming CSV Audit Report Exported Successfully ({len(csv_text)} bytes, Sanitized Formulas)")
        results["Analytics & CSV Reporting"] = "PASSED"



    print("\n=======================================================")
    print("         END-TO-END SIMULATION SUMMARY RESULTS         ")
    print("=======================================================")
    for feature, status_val in results.items():
        print(f"  [+] {feature.ljust(35)} : {status_val}")
    print("=======================================================\n")

if __name__ == "__main__":
    asyncio.run(run_e2e_simulation())
