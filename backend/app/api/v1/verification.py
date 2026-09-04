"""Certificate Verification API Endpoints (Public & Authenticated)."""
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rate_limit import check_rate_limit
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.verification import (
    PublicVerificationResponse,
    PublicVerificationStatusResponse,
    RevokeCertificateRequest,
    VerificationHistoryListResponse,
)
from app.schemas.certificate import CertificateResponse
from app.services.certificate_verification import (
    verify_certificate,
    revoke_certificate,
    restore_certificate,
    get_certificate_verification_history,
    get_project_verification_history,
)

router = APIRouter()


# ============================================================================
# PUBLIC VERIFICATION ENDPOINTS (UNAUTHENTICATED)
# ============================================================================

@router.get(
    "/verify/{verification_code}",
    response_model=PublicVerificationResponse,
    summary="Public Certificate Verification",
    description="Verifies certificate validity using its public verification code or QR link. Rate-limited and sanitized.",
)
async def public_verify_certificate_endpoint(
    verification_code: str,
    request: Request,
    method: str = Query("qr", description="Verification method: qr, code, api"),
    session: AsyncSession = Depends(get_db),
):
    """Public certificate verification endpoint with rate limiting and audit logging."""
    await check_rate_limit(
        request,
        max_requests=60,
        window_seconds=60,
        action_key="verify_public",
    )

    ua = request.headers.get("User-Agent")
    return await verify_certificate(
        session=session,
        verification_code=verification_code,
        method=method,
        user_agent=ua,
    )


@router.get(
    "/verify/{verification_code}/status",
    response_model=PublicVerificationStatusResponse,
    summary="Minimal Public Verification Status",
    description="Returns minimal validity status for a verification code.",
)
async def public_verify_certificate_status_endpoint(
    verification_code: str,
    request: Request,
    session: AsyncSession = Depends(get_db),
):
    """Minimal status verification endpoint."""
    await check_rate_limit(
        request,
        max_requests=60,
        window_seconds=60,
        action_key="verify_status",
    )

    ua = request.headers.get("User-Agent")
    res = await verify_certificate(
        session=session,
        verification_code=verification_code,
        method="api",
        user_agent=ua,
    )
    return PublicVerificationStatusResponse(
        valid=res.valid,
        status=res.status,
        certificate_id=res.certificate.certificate_id if res.certificate else None,
    )


# ============================================================================
# OWNER VERIFICATION MANAGEMENT ENDPOINTS (AUTHENTICATED)
# ============================================================================

@router.post(
    "/projects/{project_id}/certificates/{certificate_id}/revoke",
    response_model=CertificateResponse,
    summary="Revoke Certificate",
    description="Revokes a certificate with an optional reason. Authenticated project owner only.",
)
async def revoke_certificate_endpoint(
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    payload: RevokeCertificateRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
):
    """Revokes a certificate and sets revocation reason and timestamp."""
    cert = await revoke_certificate(
        session=session,
        project_id=project_id,
        certificate_id=certificate_id,
        user_id=current_user.id,
        reason=payload.reason,
    )
    return cert


@router.post(
    "/projects/{project_id}/certificates/{certificate_id}/restore",
    response_model=CertificateResponse,
    summary="Restore Revoked Certificate",
    description="Restores a previously revoked certificate back to valid status. Authenticated project owner only.",
)
async def restore_certificate_endpoint(
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
):
    """Restores a revoked certificate."""
    cert = await restore_certificate(
        session=session,
        project_id=project_id,
        certificate_id=certificate_id,
        user_id=current_user.id,
    )
    return cert


@router.get(
    "/projects/{project_id}/certificates/{certificate_id}/verification-history",
    response_model=VerificationHistoryListResponse,
    summary="Get Certificate Verification History",
    description="Retrieves paginated verification audit logs for an individual certificate. Authenticated project owner only.",
)
async def get_certificate_verification_history_endpoint(
    project_id: uuid.UUID,
    certificate_id: uuid.UUID,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
):
    """Retrieves paginated verification audit logs for a certificate."""
    return await get_certificate_verification_history(
        session=session,
        project_id=project_id,
        certificate_id=certificate_id,
        user_id=current_user.id,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/projects/{project_id}/verification-history",
    response_model=VerificationHistoryListResponse,
    summary="Get Project Verification History",
    description="Retrieves paginated verification audit logs for all certificates in a project. Authenticated project owner only.",
)
async def get_project_verification_history_endpoint(
    project_id: uuid.UUID,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
):
    """Retrieves paginated verification audit logs for a project."""
    return await get_project_verification_history(
        session=session,
        project_id=project_id,
        user_id=current_user.id,
        page=page,
        page_size=page_size,
    )
