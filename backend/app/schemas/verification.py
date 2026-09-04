"""Verification Pydantic Schemas for Public & Authenticated Endpoints."""
import uuid
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class PublicCertificateData(BaseModel):
    """Sanitized, approved public certificate data model."""
    model_config = ConfigDict(from_attributes=True)

    certificate_id: str
    recipient_name: str
    course_name: Optional[str] = None
    organization_name: Optional[str] = None
    issue_date: Optional[str] = None


class PublicVerificationResponse(BaseModel):
    """Public certificate verification response model."""
    model_config = ConfigDict(from_attributes=True)

    valid: bool
    status: str  # valid, revoked, not_found, invalid
    certificate: Optional[PublicCertificateData] = None
    message: Optional[str] = None
    verified_at: Optional[datetime] = None
    revoked_at: Optional[datetime] = None
    revocation_reason: Optional[str] = None


class PublicVerificationStatusResponse(BaseModel):
    """Minimal public verification status indicator."""
    valid: bool
    status: str
    certificate_id: Optional[str] = None


class RevokeCertificateRequest(BaseModel):
    """Owner revocation request schema."""
    reason: Optional[str] = Field(None, max_length=500, description="Reason for certificate revocation")


class VerificationLogResponse(BaseModel):
    """Owner verification audit log schema."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    certificate_id: Optional[uuid.UUID] = None
    project_id: Optional[uuid.UUID] = None
    verification_code_entered: Optional[str] = None
    verification_result: str
    verification_method: str
    user_agent: Optional[str] = None
    verified_at: datetime
    created_at: datetime


class VerificationHistoryListResponse(BaseModel):
    """Paginated list of verification audit logs."""
    items: List[VerificationLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
