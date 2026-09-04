"""Certificate Generation Business Logic & Batch Orchestration Service."""
import uuid
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.project import Project
from app.models.template import Template
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow
from app.models.generation_job import GenerationJob
from app.models.certificate import Certificate
from app.services.certificate_renderer import render_certificate, resolve_field_text
from app.services.certificate_storage import (
    generate_safe_certificate_path,
    delete_certificate_file,
)
from app.services.certificate_verification import (
    generate_verification_credentials,
    build_verification_url,
)
from app.core.logging import logger

REQUIRED_MAPPINGS = {"recipient_name", "certificate_id"}


async def verify_project_ownership(
    session: AsyncSession, project_id: uuid.UUID, user_id: uuid.UUID
) -> Project:
    """Verifies that the project exists and belongs to the authenticated user."""
    stmt = select(Project).where(Project.id == project_id, Project.user_id == user_id)
    res = await session.execute(stmt)
    project = res.scalar_one_or_none()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found or you do not have permission to access it.",
        )
    return project


async def verify_generation_preconditions(
    session: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    template_id: uuid.UUID,
    dataset_id: uuid.UUID,
    output_format: str,
) -> tuple[Project, Template, Dataset, List[DatasetRow]]:
    """Validates all multi-tenant ownership, relationship, mapping, and validation prerequisites."""
    # 1. Project ownership
    project = await verify_project_ownership(session, project_id, user_id)

    # 2. Output format check
    fmt = output_format.lower().lstrip(".")
    if fmt not in {"pdf", "png"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid output format '{output_format}'. Must be 'pdf' or 'png'.",
        )

    # 3. Template verification (must belong to this project)
    stmt_tmpl = select(Template).where(Template.id == template_id, Template.project_id == project_id)
    res_tmpl = await session.execute(stmt_tmpl)
    template = res_tmpl.scalar_one_or_none()
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template not found or does not belong to this project.",
        )

    # 4. Dataset verification (must belong to this project)
    stmt_ds = select(Dataset).where(Dataset.id == dataset_id, Dataset.project_id == project_id)
    res_ds = await session.execute(stmt_ds)
    dataset = res_ds.scalar_one_or_none()
    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found or does not belong to this project.",
        )

    # 5. Dataset validation state
    if dataset.status not in {"validated", "error"} or not dataset.validation_summary:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This dataset has not been validated yet. Please validate the dataset before generating certificates.",
        )

    # 6. Column mapping check
    mapping = dataset.column_mapping or {}
    mapped_targets = set(mapping.values())
    missing_required = REQUIRED_MAPPINGS - mapped_targets
    if missing_required:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Dataset column mapping is missing required certificate fields: {', '.join(sorted(missing_required))}.",
        )

    # 7. Query valid dataset rows
    stmt_rows = (
        select(DatasetRow)
        .where(
            DatasetRow.dataset_id == dataset_id,
            DatasetRow.validation_status == "valid",
        )
        .order_by(DatasetRow.row_number.asc())
    )
    res_rows = await session.execute(stmt_rows)
    valid_rows = list(res_rows.scalars().all())

    if not valid_rows:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The selected dataset contains no valid rows for certificate generation.",
        )

    return project, template, dataset, valid_rows


async def execute_certificate_generation(
    session: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    template_id: uuid.UUID,
    dataset_id: uuid.UUID,
    output_format: str = "pdf",
) -> GenerationJob:
    """Executes the full certificate generation pipeline for all valid rows in a dataset."""
    project, template, dataset, valid_rows = await verify_generation_preconditions(
        session, project_id, user_id, template_id, dataset_id, output_format
    )

    fmt = output_format.lower().lstrip(".")
    total_count = len(valid_rows)

    # Create GenerationJob record
    job = GenerationJob(
        project_id=project_id,
        template_id=template_id,
        dataset_id=dataset_id,
        output_format=fmt,
        status="running",
        total_count=total_count,
        success_count=0,
        failed_count=0,
        progress=0.0,
        error_summary={},
    )
    session.add(job)
    await session.commit()
    await session.refresh(job)

    success_count = 0
    failed_count = 0
    row_errors = []

    # Process valid rows
    for row in valid_rows:
        target_path = generate_safe_certificate_path(project_id, job.id, fmt)
        recipient = resolve_field_text("recipient_name", "", dataset.column_mapping or {}, row.row_data)
        cert_id = resolve_field_text("certificate_id", "", dataset.column_mapping or {}, row.row_data)

        if not recipient:
            recipient = f"Recipient Row {row.row_number}"
        if not cert_id:
            cert_id = f"CERT-{row.row_number:04d}"

        v_code, v_hash = generate_verification_credentials()
        v_url = build_verification_url(v_code)

        try:
            render_certificate(
                template=template,
                row_data=row.row_data,
                column_mapping=dataset.column_mapping or {},
                output_file_path=target_path,
                output_format=fmt,
                verification_url=v_url,
            )

            cert = Certificate(
                project_id=project_id,
                template_id=template_id,
                dataset_id=dataset_id,
                dataset_row_id=row.id,
                generation_job_id=job.id,
                certificate_id=cert_id,
                recipient_name=recipient,
                output_format=fmt,
                file_path=target_path,
                status="generated",
                error_message=None,
                verification_code=v_code,
                verification_token_hash=v_hash,
                verification_status="valid",
                verification_enabled=True,
            )
            session.add(cert)
            success_count += 1

        except Exception as exc:
            logger.warning(f"Failed to render certificate for row {row.row_number}: {str(exc)}")
            delete_certificate_file(target_path)

            cert = Certificate(
                project_id=project_id,
                template_id=template_id,
                dataset_id=dataset_id,
                dataset_row_id=row.id,
                generation_job_id=job.id,
                certificate_id=cert_id,
                recipient_name=recipient,
                output_format=fmt,
                file_path="",
                status="failed",
                error_message=str(exc),
                verification_code=v_code,
                verification_token_hash=v_hash,
                verification_status="valid",
                verification_enabled=True,
            )
            session.add(cert)
            failed_count += 1
            row_errors.append({"row_number": row.row_number, "certificate_id": cert_id, "error": str(exc)})

    # Finalize GenerationJob
    job.success_count = success_count
    job.failed_count = failed_count
    job.progress = 100.0
    job.completed_at = datetime.now(timezone.utc)
    job.error_summary = {
        "total": total_count,
        "success": success_count,
        "failed": failed_count,
        "errors": row_errors,
    }

    if failed_count == 0:
        job.status = "completed"
    elif success_count > 0:
        job.status = "completed_with_errors"
    else:
        job.status = "failed"

    await session.commit()
    await session.refresh(job)
    return job
