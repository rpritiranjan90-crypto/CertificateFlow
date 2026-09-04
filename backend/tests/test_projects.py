"""Project Management CRUD & Cascade Tests."""
import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from sqlalchemy import select
from app.main import app
from app.core.database import AsyncSessionLocal
from app.models.user import User
from app.models.project import Project


@pytest.mark.asyncio
async def test_project_crud_lifecycle():
    """Verify complete CRUD lifecycle of projects for authenticated user."""
    transport = ASGITransport(app=app)
    unique_email = f"proj_user_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register user
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Project Owner"},
        )
        token = reg_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. List projects initially -> empty
        list_res = await client.get("/api/v1/projects", headers=headers)
        assert list_res.status_code == 200
        assert list_res.json()["total"] == 0
        assert list_res.json()["projects"] == []

        # 2. Create project
        create_res = await client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Annual Hackathon 2026", "description": "Certificates for winners"},
        )
        assert create_res.status_code == 201
        project_data = create_res.json()
        project_id = project_data["id"]
        assert project_data["name"] == "Annual Hackathon 2026"
        assert project_data["status"] == "draft"

        # 3. List projects -> 1 item
        list_res2 = await client.get("/api/v1/projects", headers=headers)
        assert list_res2.status_code == 200
        assert list_res2.json()["total"] == 1
        assert list_res2.json()["projects"][0]["id"] == project_id

        # 4. Get project by ID
        get_res = await client.get(f"/api/v1/projects/{project_id}", headers=headers)
        assert get_res.status_code == 200
        assert get_res.json()["name"] == "Annual Hackathon 2026"

        # 5. Update / Rename project
        update_res = await client.patch(
            f"/api/v1/projects/{project_id}",
            headers=headers,
            json={"name": "Annual Hackathon 2026 - Final"},
        )
        assert update_res.status_code == 200
        assert update_res.json()["name"] == "Annual Hackathon 2026 - Final"

        # 6. Delete project
        del_res = await client.delete(f"/api/v1/projects/{project_id}", headers=headers)
        assert del_res.status_code == 200
        assert del_res.json()["success"] is True

        # 7. Verify project no longer exists
        get_after_del = await client.get(f"/api/v1/projects/{project_id}", headers=headers)
        assert get_after_del.status_code == 404


@pytest.mark.asyncio
async def test_foreign_key_cascade_deletion():
    """Verify that deleting a User record cascades and deletes their projects."""
    transport = ASGITransport(app=app)
    unique_email = f"cascade_{uuid.uuid4().hex[:8]}@example.com"

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register user
        reg_res = await client.post(
            "/api/v1/auth/register",
            json={"email": unique_email, "password": "SecurePassword123!", "full_name": "Cascade User"},
        )
        token = reg_res.json()["access_token"]
        user_id = uuid.UUID(reg_res.json()["user"]["id"])
        headers = {"Authorization": f"Bearer {token}"}

        # Create 2 projects for this user
        res1 = await client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Cascade Project 1"},
        )
        res2 = await client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Cascade Project 2"},
        )
        p1_id = uuid.UUID(res1.json()["id"])
        p2_id = uuid.UUID(res2.json()["id"])

        # Manually delete user from DB directly
        async with AsyncSessionLocal() as db:
            user_obj = await db.get(User, user_id)
            assert user_obj is not None
            await db.delete(user_obj)
            await db.commit()

            # Verify projects are also deleted by database ON DELETE CASCADE
            q1 = await db.execute(select(Project).where(Project.id == p1_id))
            q2 = await db.execute(select(Project).where(Project.id == p2_id))
            assert q1.scalar_one_or_none() is None
            assert q2.scalar_one_or_none() is None
