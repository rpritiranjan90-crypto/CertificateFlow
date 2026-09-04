"""Template Management CRUD & Background Upload Tests."""
import io
import os
import uuid
import pytest
from PIL import Image
from httpx import AsyncClient, ASGITransport
from sqlalchemy import select
from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.project import Project
from app.models.template import Template
from app.models.template_field import TemplateField


def create_test_image(format_type: str = "PNG", size: tuple = (1200, 800), color: str = "blue") -> io.BytesIO:
    """Helper that creates an in-memory test image."""
    img_byte_arr = io.BytesIO()
    img = Image.new("RGB", size, color=color)
    img.save(img_byte_arr, format=format_type)
    img_byte_arr.seek(0)
    return img_byte_arr


@pytest.mark.asyncio
async def test_template_crud_lifecycle():
    """Verify complete CRUD lifecycle for certificate templates."""
    transport = ASGITransport(app=app)
    unique_email = f"template_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register user
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Template Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project
        proj_res = await client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Certificate Workshop 2026"},
        )
        project_id = proj_res.json()["id"]

        # 1. List templates initially -> 0
        list_res = await client.get(f"/api/v1/projects/{project_id}/templates", headers=headers)
        assert list_res.status_code == 200
        assert list_res.json()["total"] == 0

        # 2. Create template
        create_res = await client.post(
            f"/api/v1/projects/{project_id}/templates",
            headers=headers,
            json={"name": "Workshop Completion Certificate"},
        )
        assert create_res.status_code == 201
        tmpl_data = create_res.json()
        template_id = tmpl_data["id"]
        assert tmpl_data["name"] == "Workshop Completion Certificate"
        assert tmpl_data["status"] == "draft"

        # 3. Get template by ID
        get_res = await client.get(f"/api/v1/projects/{project_id}/templates/{template_id}", headers=headers)
        assert get_res.status_code == 200
        assert get_res.json()["id"] == template_id

        # 4. Update template and save fields
        fields_payload = [
            {
                "field_key": "recipient_name",
                "field_type": "text",
                "label": "Recipient Name",
                "x": 400.0,
                "y": 300.0,
                "typography": {
                    "font_family": "Playfair Display",
                    "font_size": 48.0,
                    "font_weight": "bold",
                    "color": "#1E293B",
                    "alignment": "center",
                },
                "default_text": "John Doe",
                "z_index": 1,
            },
            {
                "field_key": "course_name",
                "field_type": "text",
                "label": "Course Name",
                "x": 400.0,
                "y": 420.0,
                "typography": {
                    "font_family": "Inter",
                    "font_size": 24.0,
                    "font_weight": "normal",
                    "color": "#475569",
                    "alignment": "center",
                },
                "default_text": "Advanced Python",
                "z_index": 2,
            },
        ]
        patch_res = await client.patch(
            f"/api/v1/projects/{project_id}/templates/{template_id}",
            headers=headers,
            json={
                "name": "Workshop Completion Certificate - Final",
                "canvas_config": {"zoom": 1.0, "version": "5.3.0"},
                "fields": fields_payload,
            },
        )
        assert patch_res.status_code == 200
        updated_data = patch_res.json()
        assert updated_data["name"] == "Workshop Completion Certificate - Final"
        assert len(updated_data["fields"]) == 2
        assert updated_data["fields"][0]["field_key"] == "recipient_name"
        assert updated_data["fields"][0]["typography"]["font_family"] == "Playfair Display"

        # 5. Delete template
        del_res = await client.delete(f"/api/v1/projects/{project_id}/templates/{template_id}", headers=headers)
        assert del_res.status_code == 200
        assert del_res.json()["success"] is True

        # 6. Verify template no longer exists
        get_after = await client.get(f"/api/v1/projects/{project_id}/templates/{template_id}", headers=headers)
        assert get_after.status_code == 404


@pytest.mark.asyncio
async def test_upload_valid_formats_and_replacement():
    """Verify background image upload for PNG, JPG, and WebP, plus background replacement."""
    transport = ASGITransport(app=app)
    unique_email = f"bg_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "BG Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project & template
        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "BG Project"})
        project_id = proj_res.json()["id"]

        tmpl_res = await client.post(
            f"/api/v1/projects/{project_id}/templates",
            headers=headers,
            json={"name": "BG Template"},
        )
        template_id = tmpl_res.json()["id"]

        # 1. Upload valid PNG (1920x1080)
        png_stream = create_test_image("PNG", (1920, 1080), color="green")
        upload_png = await client.post(
            f"/api/v1/projects/{project_id}/templates/{template_id}/background",
            headers=headers,
            files={"file": ("certificate.png", png_stream, "image/png")},
        )
        assert upload_png.status_code == 200
        data_png = upload_png.json()
        assert data_png["background_width"] == 1920
        assert data_png["background_height"] == 1080
        assert data_png["has_background"] is True

        # Verify streaming background
        get_bg = await client.get(f"/api/v1/projects/{project_id}/templates/{template_id}/background", headers=headers)
        assert get_bg.status_code == 200
        assert get_bg.headers["content-type"] == "image/png"
        assert len(get_bg.content) > 0

        # 2. Replace with valid JPEG (1600x1200)
        jpeg_stream = create_test_image("JPEG", (1600, 1200), color="red")
        upload_jpeg = await client.post(
            f"/api/v1/projects/{project_id}/templates/{template_id}/background",
            headers=headers,
            files={"file": ("certificate.jpg", jpeg_stream, "image/jpeg")},
        )
        assert upload_jpeg.status_code == 200
        assert upload_jpeg.json()["background_width"] == 1600
        assert upload_jpeg.json()["background_height"] == 1200

        # 3. Replace with valid WebP (1400x900)
        webp_stream = create_test_image("WEBP", (1400, 900), color="purple")
        upload_webp = await client.post(
            f"/api/v1/projects/{project_id}/templates/{template_id}/background",
            headers=headers,
            files={"file": ("certificate.webp", webp_stream, "image/webp")},
        )
        assert upload_webp.status_code == 200
        assert upload_webp.json()["background_width"] == 1400
        assert upload_webp.json()["background_height"] == 900


@pytest.mark.asyncio
async def test_project_cascade_deletes_templates():
    """Verify deleting a Project cascades and removes associated templates and template_fields."""
    transport = ASGITransport(app=app)
    unique_email = f"cascade_tmpl_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Cascade Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project
        proj_res = await client.post("/api/v1/projects", headers=headers, json={"name": "Cascade Test Proj"})
        project_id = uuid.UUID(proj_res.json()["id"])

        # Create template with fields
        tmpl_res = await client.post(
            f"/api/v1/projects/{project_id}/templates",
            headers=headers,
            json={"name": "Cascade Template"},
        )
        template_id = uuid.UUID(tmpl_res.json()["id"])

        await client.patch(
            f"/api/v1/projects/{project_id}/templates/{template_id}",
            headers=headers,
            json={
                "fields": [
                    {"field_key": "name", "x": 100, "y": 100, "typography": {"font_size": 20}},
                ]
            },
        )

        # Delete the parent project
        del_proj = await client.delete(f"/api/v1/projects/{project_id}", headers=headers)
        assert del_proj.status_code == 200

        # Verify in DB directly that template and template_fields were cleanly removed by ON DELETE CASCADE
        async with AsyncSessionLocal() as db:
            q_tmpl = await db.execute(select(Template).where(Template.id == template_id))
            assert q_tmpl.scalar_one_or_none() is None

            q_fields = await db.execute(select(TemplateField).where(TemplateField.template_id == template_id))
            assert len(q_fields.scalars().all()) == 0
