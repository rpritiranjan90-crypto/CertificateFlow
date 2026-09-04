"""Certificate & Generation Job REST API Endpoints."""
import os
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status, Response
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.certificate import Certificate
from app.models.generation_job import GenerationJob
from app.schemas.certificate import (
    GenerationRequest,
    GenerationJobResponse,
    CertificateResponse,
    CertificateListResponse,
)
from app.services.generation import (
    verify_project_ownership,
    execute_certificate_generation,
)
from app.services.certificate_generator import regenerate_single_certificate
from app.services.certificate_storage import (
    is_safe_certificate_path,
    delete_certificate_file,
    create_certificates_zip,
)
from app.core.logging import logger

router = APIRouter()


@router.post(
    "/projects/{project_id}/certificates/generate",
    response_model=GenerationJobResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate certificates for a project using a template and dataset",
)
async def generate_certificates(
    project_id: uuid.UUID,
    payload: GenerationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Executes personalized certificate generation for all valid rows in the selected dataset."""
    job = await execute_certificate_generation(
        session=db,
        project_id=project_id,
        user_id=current_user.id,
        template_id=payload.template_id,
        dataset_id=payload.dataset_id,
        output_format=payload.output_format,
    )
    return job


@router.get(
    "/projects/{project_id}/generation-jobs/{job_id}",
    response_model=GenerationJobResponse,
    summary="Get generation job status and progress",
)
async def get_generation_job(
    project_id: uuid.UUID,
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieves current execution progress and metrics for a generation job."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(GenerationJob).where(
        GenerationJob.id == job_id,
        GenerationJob.project_id == project_id,
    )
    res = await db.execute(stmt)
    job = res.scalar_one_or_none()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Generation job not found in this project.",
        )
    return job


@router.get(
    "/projects/{project_id}/certificates",
    response_model=CertificateListResponse,
    summary="List certificates for a project",
)
async def list_certificates(
    project_id: uuid.UUID,
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    status: Optional[str] = Query(None, description="Filter by status: generated, failed"),
    search: Optional[str] = Query(None, description="Search recipient name or certificate ID"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Returns paginated list of generated certificates for a project."""
    await verify_project_ownership(db, project_id, current_user.id)

    query = select(Certificate).where(Certificate.project_id == project_id)

    if status:
        query = query.where(Certificate.status == status.strip().lower())

    if search:
        search_term = f"%{search.strip()}%"
        query = query.where(
            or_(
                Certificate.recipient_name.ilike(search_term),
                Certificate.certificate_id.ilike(search_term),
            )
        )

    # Count total matching
    count_stmt = select(func.count()).select_from(query.subquery())
    total_res = await db.execute(count_stmt)
    total = total_res.scalar_one()

    # Pagination
    offset = (page - 1) * page_size
    query = query.order_by(Certificate.created_at.desc()).offset(offset).limit(page_size)
    res = await db.execute(query)
    certificates = list(res.scalars().all())

    return CertificateListResponse(
        certificates=certificates,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/projects/{project_id}/certificates/{certificate_id}",
    response_model=CertificateResponse,
    summary="Get single certificate details",
)
async def get_certificate(
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieves metadata for a specific certificate."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(Certificate).where(
        Certificate.id == certificate_id,
        Certificate.project_id == project_id,
    )
    res = await db.execute(stmt)
    cert = res.scalar_one_or_none()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found in this project.",
        )
    return cert


@router.get(
    "/projects/{project_id}/certificates/{certificate_id}/download",
    summary="Download or stream an individual certificate file",
)
async def download_certificate(
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Safely serves the rendered PDF or PNG certificate file."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(Certificate).where(
        Certificate.id == certificate_id,
        Certificate.project_id == project_id,
    )
    res = await db.execute(stmt)
    cert = res.scalar_one_or_none()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found in this project.",
        )

    file_path = cert.file_path
    if not file_path or not is_safe_certificate_path(file_path) or not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate file does not exist on storage.",
        )

    media_type = "application/pdf" if cert.output_format == "pdf" else "image/png"
    clean_filename = f"{cert.certificate_id}.{cert.output_format}"

    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=clean_filename,
    )


@router.get(
    "/projects/{project_id}/generation-jobs/{job_id}/download",
    summary="Download all certificates in a generation job as a ZIP archive",
)
async def download_generation_job_zip(
    project_id: uuid.UUID,
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Bundles all successfully generated certificates from a job into a ZIP archive."""
    await verify_project_ownership(db, project_id, current_user.id)

    # Verify job belongs to project
    stmt_job = select(GenerationJob).where(
        GenerationJob.id == job_id,
        GenerationJob.project_id == project_id,
    )
    res_job = await db.execute(stmt_job)
    job = res_job.scalar_one_or_none()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Generation job not found in this project.",
        )

    # Query all generated certificates for this job
    stmt_certs = select(Certificate).where(
        Certificate.generation_job_id == job_id,
        Certificate.project_id == project_id,
        Certificate.status == "generated",
    )
    res_certs = await db.execute(stmt_certs)
    certs = list(res_certs.scalars().all())

    if not certs:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No generated certificates available to download for this job.",
        )

    zip_buffer = create_certificates_zip(certs)
    zip_bytes = zip_buffer.getvalue()

    archive_filename = f"certificates_{str(job.id)[:8]}.zip"
    return Response(
        content=zip_bytes,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{archive_filename}"'},
    )


@router.post(
    "/projects/{project_id}/certificates/{certificate_id}/regenerate",
    response_model=CertificateResponse,
    summary="Regenerate an individual certificate",
)
async def regenerate_certificate(
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Regenerates a single certificate using its assigned template and dataset row."""
    updated_cert = await regenerate_single_certificate(
        session=db,
        project_id=project_id,
        certificate_id=certificate_id,
        user_id=current_user.id,
    )
    return updated_cert


@router.delete(
    "/projects/{project_id}/certificates/{certificate_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a certificate",
)
async def delete_certificate(
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Deletes a certificate database record and its stored file."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(Certificate).where(
        Certificate.id == certificate_id,
        Certificate.project_id == project_id,
    )
    res = await db.execute(stmt)
    cert = res.scalar_one_or_none()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found in this project.",
        )

    # Clean up file on disk
    delete_certificate_file(cert.file_path)

    # Remove database record
    await db.delete(cert)
    await db.commit()
    return None

