"""Certificate Verification Security Service & Audit Log Orchestrator."""
import hmac
import hashlib
import secrets
import uuid
from typing import Optional, Tuple, List, Dict, Any
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc

from app.models.project import Project
from app.models.certificate import Certificate
from app.models.dataset_row import DatasetRow
from app.models.dataset import Dataset
from app.models.template import Template
from app.models.certificate_verification_log import CertificateVerificationLog
from app.models.activity_log import ActivityLog
from app.schemas.verification import (
    PublicCertificateData,
    PublicVerificationResponse,
    PublicVerificationStatusResponse,
    VerificationLogResponse,
    VerificationHistoryListResponse,
)
from app.core.config import settings
from app.core.logging import logger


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


def generate_verification_credentials() -> Tuple[str, str]:
    """Generates a cryptographically secure, collision-resistant verification code and its SHA-256 hash.
    
    Returns:
        Tuple[verification_code, verification_token_hash]
    """
    # 16 random hex characters (64 bits entropy) -> formatted as CF-XXXXXXXXXXXXXXXX
    code_raw = secrets.token_hex(8).upper()
    verification_code = f"CF-{code_raw}"
    token_hash = hashlib.sha256(verification_code.encode("utf-8")).hexdigest()
    return verification_code, token_hash


def build_verification_url(verification_code: str) -> str:
    """Builds the full public verification URL for QR codes and links."""
    base_url = (settings.VERIFICATION_BASE_URL or "http://localhost:5173/verify").rstrip("/")
    return f"{base_url}/{verification_code}"


async def verify_certificate(
    session: AsyncSession,
    verification_code: str,
    method: str = "qr",
    user_agent: Optional[str] = None,
) -> PublicVerificationResponse:
    """Verifies a certificate by its public verification code and records an audit log.
    
    Data Minimization:
        Only approved public fields (certificate_id, recipient_name, course_name, organization_name, issue_date)
        are returned. Private dataset records, emails, passwords, database UUIDs, and SMTP credentials
        are strictly stripped.
    """
    # 1. Sanitize & Normalize Input
    raw_code = str(verification_code or "").strip()
    sanitized_ua = (user_agent or "")[:300] if user_agent else None
    sanitized_method = method if method in {"qr", "code", "api"} else "code"

    if not raw_code or len(raw_code) > 100:
        log = CertificateVerificationLog(
            certificate_id=None,
            project_id=None,
            verification_code_entered=raw_code[:50],
            verification_result="invalid",
            verification_method=sanitized_method,
            user_agent=sanitized_ua,
        )
        session.add(log)
        await session.commit()
        return PublicVerificationResponse(
            valid=False,
            status="invalid",
            certificate=None,
            message="Invalid certificate verification code format.",
        )

    # 2. Locate Candidate Certificate
    stmt = (
        select(Certificate)
        .where(
            func.upper(Certificate.verification_code) == raw_code.upper()
        )
    )
    res = await session.execute(stmt)
    cert = res.scalar_one_or_none()

    # 3. Not Found Handling
    if not cert:
        log = CertificateVerificationLog(
            certificate_id=None,
            project_id=None,
            verification_code_entered=raw_code[:50],
            verification_result="not_found",
            verification_method=sanitized_method,
            user_agent=sanitized_ua,
        )
        session.add(log)
        await session.commit()
        return PublicVerificationResponse(
            valid=False,
            status="not_found",
            certificate=None,
            message="The requested certificate could not be found. Please check the verification code or QR link.",
        )

    # 4. Cryptographic Hash Validation
    expected_hash = hashlib.sha256(cert.verification_code.encode("utf-8")).hexdigest()
    if not hmac.compare_digest(cert.verification_token_hash, expected_hash):
        log = CertificateVerificationLog(
            certificate_id=cert.id,
            project_id=cert.project_id,
            verification_code_entered=raw_code[:50],
            verification_result="invalid",
            verification_method=sanitized_method,
            user_agent=sanitized_ua,
        )
        session.add(log)
        await session.commit()
        return PublicVerificationResponse(
            valid=False,
            status="invalid",
            certificate=None,
            message="Certificate verification integrity check failed.",
        )

    # 5. Revoked / Disabled Handling
    if cert.verification_status == "revoked" or not cert.verification_enabled:
        log = CertificateVerificationLog(
            certificate_id=cert.id,
            project_id=cert.project_id,
            verification_code_entered=raw_code[:50],
            verification_result="revoked",
            verification_method=sanitized_method,
            user_agent=sanitized_ua,
        )
        session.add(log)
        await session.commit()
        return PublicVerificationResponse(
            valid=False,
            status="revoked",
            certificate=None,
            message="This certificate has been revoked and is no longer valid.",
            revoked_at=cert.revoked_at,
            revocation_reason=cert.revocation_reason,
        )

    # 6. Extract Approved Public Information
    course_name = None
    organization_name = "CertificateFlow"
    issue_date = cert.issued_at.strftime("%d %B %Y") if cert.issued_at else None

    # Load associated project name if available for organization
    stmt_proj = select(Project).where(Project.id == cert.project_id)
    res_proj = await session.execute(stmt_proj)
    proj = res_proj.scalar_one_or_none()
    if proj:
        organization_name = proj.name

    # Load course/event info from dataset row if present
    if cert.dataset_row_id:
        stmt_row = select(DatasetRow).where(DatasetRow.id == cert.dataset_row_id)
        res_row = await session.execute(stmt_row)
        d_row = res_row.scalar_one_or_none()
        if d_row and d_row.row_data:
            for k, v in d_row.row_data.items():
                if k.lower() in ("course", "course_name", "course name", "event", "program"):
                    course_name = str(v)
                    break

            if not course_name and cert.dataset_id:
                stmt_ds = select(Dataset).where(Dataset.id == cert.dataset_id)
                res_ds = await session.execute(stmt_ds)
                ds = res_ds.scalar_one_or_none()
                if ds and ds.column_mapping:
                    for raw_col, mapped_field in ds.column_mapping.items():
                        if mapped_field in ("course", "course_name", "event", "program"):
                            val = d_row.row_data.get(raw_col)
                            if val:
                                course_name = str(val)
                                break

    public_cert = PublicCertificateData(
        certificate_id=cert.certificate_id,
        recipient_name=cert.recipient_name,
        course_name=course_name,
        organization_name=organization_name,
        issue_date=issue_date,
    )

    # 7. Record Valid Verification Event
    log = CertificateVerificationLog(
        certificate_id=cert.id,
        project_id=cert.project_id,
        verification_code_entered=raw_code[:50],
        verification_result="valid",
        verification_method=sanitized_method,
        user_agent=sanitized_ua,
    )
    session.add(log)
    await session.commit()

    return PublicVerificationResponse(
        valid=True,
        status="valid",
        certificate=public_cert,
        message="Certificate is authentic and verified.",
        verified_at=datetime.now(timezone.utc),
    )


async def revoke_certificate(
    session: AsyncSession,
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    user_id: uuid.UUID,
    reason: Optional[str] = None,
) -> Certificate:
    """Revokes a certificate belonging to a project owned by the user."""
    await verify_project_ownership(session, project_id, user_id)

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

    cert.verification_status = "revoked"
    cert.revoked_at = datetime.now(timezone.utc)
    cert.revocation_reason = (reason or "Revoked by project administrator").strip()

    act = ActivityLog(
        project_id=project_id,
        user_id=user_id,
        action="CERTIFICATE_REVOKED",
        entity_type="certificate",
        entity_id=certificate_id,
        description=f"Certificate {cert.certificate_id} for {cert.recipient_name} was revoked: {cert.revocation_reason}",
        activity_metadata={"reason": cert.revocation_reason},
    )
    session.add(act)

    await session.commit()
    await session.refresh(cert)
    return cert


async def restore_certificate(
    session: AsyncSession,
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Certificate:
    """Restores a revoked certificate to valid status."""
    await verify_project_ownership(session, project_id, user_id)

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

    cert.verification_status = "valid"
    cert.revoked_at = None
    cert.revocation_reason = None

    act = ActivityLog(
        project_id=project_id,
        user_id=user_id,
        action="CERTIFICATE_RESTORED",
        entity_type="certificate",
        entity_id=certificate_id,
        description=f"Certificate {cert.certificate_id} for {cert.recipient_name} was restored to valid state",
        activity_metadata={},
    )
    session.add(act)

    await session.commit()
    await session.refresh(cert)
    return cert


async def get_certificate_verification_history(
    session: AsyncSession,
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    user_id: uuid.UUID,
    page: int = 1,
    page_size: int = 20,
) -> VerificationHistoryListResponse:
    """Retrieves paginated verification audit logs for an individual certificate."""
    await verify_project_ownership(session, project_id, user_id)

    # Ensure certificate belongs to project
    stmt_c = select(Certificate).where(
        Certificate.id == certificate_id,
        Certificate.project_id == project_id,
    )
    res_c = await session.execute(stmt_c)
    if not res_c.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found in this project.",
        )

    offset = (page - 1) * page_size
    stmt_count = (
        select(func.count(CertificateVerificationLog.id))
        .where(CertificateVerificationLog.certificate_id == certificate_id)
    )
    total_res = await session.execute(stmt_count)
    total = total_res.scalar() or 0

    stmt_items = (
        select(CertificateVerificationLog)
        .where(CertificateVerificationLog.certificate_id == certificate_id)
        .order_by(desc(CertificateVerificationLog.verified_at))
        .offset(offset)
        .limit(page_size)
    )
    items_res = await session.execute(stmt_items)
    items = list(items_res.scalars().all())

    total_pages = max(1, (total + page_size - 1) // page_size) if total > 0 else 1

    return VerificationHistoryListResponse(
        items=[
            VerificationLogResponse.model_validate(item)
            for item in items
        ],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


async def get_project_verification_history(
    session: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    page: int = 1,
    page_size: int = 20,
) -> VerificationHistoryListResponse:
    """Retrieves paginated verification audit logs for an entire project."""
    await verify_project_ownership(session, project_id, user_id)

    offset = (page - 1) * page_size
    stmt_count = (
        select(func.count(CertificateVerificationLog.id))
        .where(CertificateVerificationLog.project_id == project_id)
    )
    total_res = await session.execute(stmt_count)
    total = total_res.scalar() or 0

    stmt_items = (
        select(CertificateVerificationLog)
        .where(CertificateVerificationLog.project_id == project_id)
        .order_by(desc(CertificateVerificationLog.verified_at))
        .offset(offset)
        .limit(page_size)
    )
    items_res = await session.execute(stmt_items)
    items = list(items_res.scalars().all())

    total_pages = max(1, (total + page_size - 1) // page_size) if total > 0 else 1

    return VerificationHistoryListResponse(
        items=[
            VerificationLogResponse.model_validate(item)
            for item in items
        ],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
