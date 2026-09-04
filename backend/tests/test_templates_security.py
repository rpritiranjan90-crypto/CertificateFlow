"""Template Upload Security & Multi-Tenant IDOR Protection Tests."""
import io
import uuid
import pytest
from PIL import Image
from httpx import AsyncClient, ASGITransport
from app.main import app


def create_test_image(format_type: str = "PNG", size: tuple = (1200, 800)) -> io.BytesIO:
    img_byte_arr = io.BytesIO()
    img = Image.new("RGB", size, color="blue")
    img.save(img_byte_arr, format=format_type)
    img_byte_arr.seek(0)
    return img_byte_arr


@pytest.mark.asyncio
async def test_reject_unsupported_file_types():
    """Verify that executable, pdf, or text files are rejected."""
    transport = ASGITransport(app=app)
    unique_email = f"sec_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Sec Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj = await client.post("/api/v1/projects", headers=headers, json={"name": "Sec Proj"})
        project_id = proj.json()["id"]

        tmpl = await client.post(f"/api/v1/projects/{project_id}/templates", headers=headers, json={"name": "Sec Tmpl"})
        template_id = tmpl.json()["id"]

        # 1. Test .txt upload
        res_txt = await client.post(
            f"/api/v1/projects/{project_id}/templates/{template_id}/background",
            headers=headers,
            files={"file": ("malicious.txt", io.BytesIO(b"Hello world"), "text/plain")},
        )
        assert res_txt.status_code == 400
        assert "unsupported" in res_txt.json()["detail"].lower()

        # 2. Test .exe disguised as .png
        fake_exe = io.BytesIO(b"MZ\x90\x00\x03\x00\x00\x00FakeWindowsExecutableContent")
        res_exe = await client.post(
            f"/api/v1/projects/{project_id}/templates/{template_id}/background",
            headers=headers,
            files={"file": ("virus.png", fake_exe, "image/png")},
        )
        assert res_exe.status_code == 400
        assert "not a valid image" in res_exe.json()["detail"].lower() or "corrupted" in res_exe.json()["detail"].lower()


@pytest.mark.asyncio
async def test_reject_oversized_images():
    """Verify images exceeding MAX_UPLOAD_SIZE_MB (10MB) are rejected."""
    transport = ASGITransport(app=app)
    unique_email = f"big_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Big Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        proj = await client.post("/api/v1/projects", headers=headers, json={"name": "Big Proj"})
        project_id = proj.json()["id"]

        tmpl = await client.post(f"/api/v1/projects/{project_id}/templates", headers=headers, json={"name": "Big Tmpl"})
        template_id = tmpl.json()["id"]

        # Create oversized payload (> 10MB)
        oversized_data = io.BytesIO(b"0" * (11 * 1024 * 1024))
        res_big = await client.post(
            f"/api/v1/projects/{project_id}/templates/{template_id}/background",
            headers=headers,
            files={"file": ("huge_image.png", oversized_data, "image/png")},
        )
        assert res_big.status_code == 400
        assert "exceeds" in res_big.json()["detail"].lower()


@pytest.mark.asyncio
async def test_cross_user_template_idor_protection():
    """Verify strict multi-tenant isolation: User B cannot access User A's templates or background images."""
    transport = ASGITransport(app=app)

    email_a = f"alpha_{uuid.uuid4().hex[:8]}@example.com"
    email_b = f"beta_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # User A Setup
        res_a = await client.post(
            "/api/v1/auth/register",
            json={"email": email_a, "password": "Password123!", "full_name": "Alpha"},
        )
        token_a = res_a.json()["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        proj_a = await client.post("/api/v1/projects", headers=headers_a, json={"name": "Alpha Project"})
        project_a_id = proj_a.json()["id"]

        tmpl_a = await client.post(
            f"/api/v1/projects/{project_a_id}/templates",
            headers=headers_a,
            json={"name": "Alpha Private Template"},
        )
        template_a_id = tmpl_a.json()["id"]

        # Upload User A background
        img_stream = create_test_image("PNG", (1920, 1080))
        await client.post(
            f"/api/v1/projects/{project_a_id}/templates/{template_a_id}/background",
            headers=headers_a,
            files={"file": ("alpha_bg.png", img_stream, "image/png")},
        )

        # User B Setup
        res_b = await client.post(
            "/api/v1/auth/register",
            json={"email": email_b, "password": "Password123!", "full_name": "Beta"},
        )
        token_b = res_b.json()["access_token"]
        headers_b = {"Authorization": f"Bearer {token_b}"}

        proj_b = await client.post("/api/v1/projects", headers=headers_b, json={"name": "Beta Project"})
        project_b_id = proj_b.json()["id"]

        # 1. User B attempts GET User A's template list -> 404
        list_attempt = await client.get(f"/api/v1/projects/{project_a_id}/templates", headers=headers_b)
        assert list_attempt.status_code == 404

        # 2. User B attempts GET User A's template -> 404
        get_attempt = await client.get(
            f"/api/v1/projects/{project_a_id}/templates/{template_a_id}", headers=headers_b
        )
        assert get_attempt.status_code == 404
        assert "Alpha Private Template" not in get_attempt.text

        # 3. User B attempts PATCH User A's template -> 404
        patch_attempt = await client.patch(
            f"/api/v1/projects/{project_a_id}/templates/{template_a_id}",
            headers=headers_b,
            json={"name": "Hacked by Beta"},
        )
        assert patch_attempt.status_code == 404

        # 4. User B attempts DELETE User A's template -> 404
        del_attempt = await client.delete(
            f"/api/v1/projects/{project_a_id}/templates/{template_a_id}", headers=headers_b
        )
        assert del_attempt.status_code == 404

        # 5. User B attempts GET User A's background image -> 404
        bg_attempt = await client.get(
            f"/api/v1/projects/{project_a_id}/templates/{template_a_id}/background", headers=headers_b
        )
        assert bg_attempt.status_code == 404

        # 6. User B attempts POST/replace User A's background -> 404
        fake_stream = create_test_image("PNG", (800, 600))
        bg_post_attempt = await client.post(
            f"/api/v1/projects/{project_a_id}/templates/{template_a_id}/background",
            headers=headers_b,
            files={"file": ("hacked.png", fake_stream, "image/png")},
        )
        assert bg_post_attempt.status_code == 404

        # 7. Verify User A's template and background remain intact
        get_a = await client.get(
            f"/api/v1/projects/{project_a_id}/templates/{template_a_id}", headers=headers_a
        )
        assert get_a.status_code == 200
        assert get_a.json()["name"] == "Alpha Private Template"
        assert get_a.json()["has_background"] is True
