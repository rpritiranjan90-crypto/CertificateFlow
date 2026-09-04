"""Certificate Generation Service & Rendering Pipeline Orchestration."""
import os
import io
import re
import uuid
from typing import Dict, Any, Optional, Tuple, List
from datetime import datetime, timezone
from dateutil import parser as date_parser
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.project import Project
from app.models.template import Template
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow
from app.models.generation_job import GenerationJob
from app.models.certificate import Certificate
from app.services.certificate_renderer import (
    render_certificate,
    resolve_field_text,
    format_certificate_date,
    parse_hex_color_to_rgba,
)
from app.services.certificate_storage import (
    generate_safe_certificate_path,
    delete_certificate_file,
    is_safe_certificate_path,
    create_certificates_zip,
)
from app.services.generation import (
    verify_project_ownership,
    verify_generation_preconditions,
    execute_certificate_generation,
    REQUIRED_MAPPINGS,
)
from app.services.certificate_verification import (
    generate_verification_credentials,
    build_verification_url,
)
from app.core.logging import logger


async def regenerate_single_certificate(
    session: AsyncSession,
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Certificate:
    """Regenerates an individual certificate using its associated template and dataset row."""
    # 1. Verify project ownership
    await verify_project_ownership(session, project_id, user_id)

    # 2. Find Certificate
    stmt = select(Certificate).where(
        Certificate.id == certificate_id,
        Certificate.project_id == project_id,
    )
    res = await session.execute(stmt)
    cert = res.scalar_one_or_none()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found in this project.",
        )

    # 3. Find Template
    stmt_tmpl = select(Template).where(
        Template.id == cert.template_id,
        Template.project_id == project_id,
    )
    res_tmpl = await session.execute(stmt_tmpl)
    template = res_tmpl.scalar_one_or_none()
    if not template:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Associated template not found or no longer belongs to this project.",
        )

    # 4. Find Dataset
    stmt_ds = select(Dataset).where(
        Dataset.id == cert.dataset_id,
        Dataset.project_id == project_id,
    )
    res_ds = await session.execute(stmt_ds)
    dataset = res_ds.scalar_one_or_none()
    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Associated dataset not found or no longer belongs to this project.",
        )

    # 5. Find Dataset Row
    row_data: Dict[str, Any] = {}
    if cert.dataset_row_id:
        stmt_row = select(DatasetRow).where(DatasetRow.id == cert.dataset_row_id)
        res_row = await session.execute(stmt_row)
        row = res_row.scalar_one_or_none()
        if row and row.row_data:
            row_data = row.row_data

    # Fallback to reconstructing row data from certificate attributes if row is absent
    if not row_data:
        mapping = dataset.column_mapping or {}
        recipient_col = next((k for k, v in mapping.items() if v == "recipient_name"), "recipient_name")
        cert_id_col = next((k for k, v in mapping.items() if v == "certificate_id"), "certificate_id")
        row_data = {
            recipient_col: cert.recipient_name,
            cert_id_col: cert.certificate_id,
        }

    # Ensure verification credentials exist
    if not cert.verification_code or not cert.verification_token_hash:
        v_code, v_hash = generate_verification_credentials()
        cert.verification_code = v_code
        cert.verification_token_hash = v_hash
        cert.verification_status = "valid"
        cert.verification_enabled = True

    v_url = build_verification_url(cert.verification_code)

    fmt = (cert.output_format or "pdf").lower().lstrip(".")
    job_id = cert.generation_job_id or uuid.uuid4()
    target_path = generate_safe_certificate_path(project_id, job_id, fmt)

    # Clean previous output file if exists
    if cert.file_path:
        delete_certificate_file(cert.file_path)

    try:
        render_certificate(
            template=template,
            row_data=row_data,
            column_mapping=dataset.column_mapping or {},
            output_file_path=target_path,
            output_format=fmt,
            verification_url=v_url,
        )
        cert.file_path = target_path
        cert.status = "generated"
        cert.error_message = None
    except Exception as exc:
        logger.warning(f"Regeneration failed for certificate {cert.id}: {str(exc)}")
        delete_certificate_file(target_path)
        cert.file_path = ""
        cert.status = "failed"
        cert.error_message = str(exc)

    await session.commit()
    await session.refresh(cert)
    return cert
