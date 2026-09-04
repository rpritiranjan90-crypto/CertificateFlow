"""Template Management & Designer API Router.

Implements Template CRUD, secure background upload, streaming, and field synchronization.
Enforces strict multi-tenant ownership: User -> Project -> Template.
"""
import os
import uuid
from typing import List, Optional
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.template import Template
from app.models.template_field import TemplateField
from app.services.storage import (
    validate_and_save_background_image,
    delete_stored_file,
)
from app.schemas.template import (
    TemplateCreate,
    TemplateUpdate,
    TemplateResponse,
    TemplateListResponse,
    BackgroundUploadResponse,
)

router = APIRouter(tags=["Templates"])


async def _verify_project_ownership(
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    db: AsyncSession,
) -> Project:
    """Verifies the project exists and is owned by current user."""
    query = select(Project).where(
        Project.id == project_id,
        Project.user_id == user_id,
    )
    result = await db.execute(query)
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    return project


async def _get_template_with_ownership(
    template_id: uuid.UUID,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    db: AsyncSession,
) -> Template:
    """Verifies project ownership and retrieves template with eager-loaded fields."""
    await _verify_project_ownership(project_id, user_id, db)

    query = (
        select(Template)
        .options(selectinload(Template.fields))
        .where(
            Template.id == template_id,
            Template.project_id == project_id,
        )
    )
    result = await db.execute(query)
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template not found.",
        )
    return template


@router.get(
    "/projects/{project_id}/templates",
    response_model=TemplateListResponse,
    status_code=status.HTTP_200_OK,
    summary="List all certificate templates in a project",
)
async def list_templates(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TemplateListResponse:
    await _verify_project_ownership(project_id, current_user.id, db)

    query = (
        select(Template)
        .options(selectinload(Template.fields))
        .where(Template.project_id == project_id)
        .order_by(Template.updated_at.desc())
    )
    result = await db.execute(query)
    templates = result.scalars().all()

    return TemplateListResponse(
        templates=[TemplateResponse.from_orm_model(t) for t in templates],
        total=len(templates),
    )


@router.post(
    "/projects/{project_id}/templates",
    response_model=TemplateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new certificate template",
)
async def create_template(
    project_id: uuid.UUID,
    payload: TemplateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TemplateResponse:
    await _verify_project_ownership(project_id, current_user.id, db)

    template = Template(
        project_id=project_id,
        name=payload.name,
        status="draft",
        canvas_config={},
    )
    db.add(template)
    await db.commit()

    query = (
        select(Template)
        .options(selectinload(Template.fields))
        .where(Template.id == template.id)
        .execution_options(populate_existing=True)
    )
    result = await db.execute(query)
    created_template = result.scalar_one()
    return TemplateResponse.from_orm_model(created_template)


@router.get(
    "/projects/{project_id}/templates/{template_id}",
    response_model=TemplateResponse,
    status_code=status.HTTP_200_OK,
    summary="Get template details and canvas configuration",
)
async def get_template(
    project_id: uuid.UUID,
    template_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TemplateResponse:
    template = await _get_template_with_ownership(
        template_id, project_id, current_user.id, db
    )
    return TemplateResponse.from_orm_model(template)


@router.patch(
    "/projects/{project_id}/templates/{template_id}",
    response_model=TemplateResponse,
    status_code=status.HTTP_200_OK,
    summary="Update template name, canvas configuration, and dynamic fields",
)
async def update_template(
    project_id: uuid.UUID,
    template_id: uuid.UUID,
    payload: TemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TemplateResponse:
    template = await _get_template_with_ownership(
        template_id, project_id, current_user.id, db
    )

    if payload.name is not None:
        template.name = payload.name
    if payload.canvas_config is not None:
        template.canvas_config = payload.canvas_config
    if payload.status is not None:
        template.status = payload.status

    # Synchronize template fields if provided
    if payload.fields is not None:
        template.fields = [
            TemplateField(
                template_id=template.id,
                field_key=f_schema.field_key,
                field_type=f_schema.field_type,
                label=f_schema.label,
                x=f_schema.x,
                y=f_schema.y,
                width=f_schema.width,
                height=f_schema.height,
                typography=f_schema.typography,
                default_text=f_schema.default_text,
                z_index=f_schema.z_index if f_schema.z_index is not None else idx,
            )
            for idx, f_schema in enumerate(payload.fields)
        ]

    await db.commit()

    query = (
        select(Template)
        .options(selectinload(Template.fields))
        .where(Template.id == template_id)
        .execution_options(populate_existing=True)
    )
    result = await db.execute(query)
    updated_template = result.scalar_one()
    return TemplateResponse.from_orm_model(updated_template)


@router.delete(
    "/projects/{project_id}/templates/{template_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a template and clean up stored background image",
)
async def delete_template(
    project_id: uuid.UUID,
    template_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    template = await _get_template_with_ownership(
        template_id, project_id, current_user.id, db
    )

    bg_path = template.background_image_path
    await db.delete(template)
    await db.commit()

    # Safely clean up physical image file from storage
    if bg_path:
        delete_stored_file(bg_path)

    return {"success": True, "message": "Template deleted successfully"}


@router.post(
    "/projects/{project_id}/templates/{template_id}/background",
    response_model=BackgroundUploadResponse,
    status_code=status.HTTP_200_OK,
    summary="Upload or replace the certificate background image",
)
async def upload_background(
    project_id: uuid.UUID,
    template_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BackgroundUploadResponse:
    template = await _get_template_with_ownership(
        template_id, project_id, current_user.id, db
    )

    # 1. Validate image format/dimensions and save to disk
    old_bg = template.background_image_path
    saved_path, width, height = await validate_and_save_background_image(file)

    # 2. Update template record in DB
    template.background_image_path = saved_path
    template.background_width = width
    template.background_height = height
    await db.commit()

    # 3. Clean up previous background file if replaced
    if old_bg and old_bg != saved_path:
        delete_stored_file(old_bg)

    return BackgroundUploadResponse(
        template_id=template.id,
        background_width=width,
        background_height=height,
        has_background=True,
    )


@router.get(
    "/projects/{project_id}/templates/{template_id}/background",
    summary="Stream template background image with ownership verification",
)
async def get_background_image(
    project_id: uuid.UUID,
    template_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    template = await _get_template_with_ownership(
        template_id, project_id, current_user.id, db
    )

    if not template.background_image_path or not os.path.exists(
        template.background_image_path
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Background image not found for this template.",
        )

    _, ext = os.path.splitext(template.background_image_path.lower())
    media_type = "image/png"
    if ext in {".jpg", ".jpeg"}:
        media_type = "image/jpeg"
    elif ext == ".webp":
        media_type = "image/webp"

    return FileResponse(
        path=template.background_image_path,
        media_type=media_type,
        filename=f"template_bg_{template.id}{ext}",
    )
