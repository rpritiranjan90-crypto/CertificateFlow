"""Pydantic Schemas for Phase 8 Analytics, Dashboard & Reporting."""
from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    projects: int = 0
    templates: int = 0
    datasets: int = 0
    certificates: int = 0
    valid_certificates: int = 0
    revoked_certificates: int = 0
    email_campaigns: int = 0
    emails_sent: int = 0
    emails_failed: int = 0
    email_delivery_rate: float = 0.0
    verification_attempts: int = 0
    successful_verifications: int = 0
    revoked_verifications: int = 0


class CertificateAnalytics(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    total: int = 0
    valid: int = 0
    revoked: int = 0
    generated_today: int = 0
    generated_this_week: int = 0
    generated_this_month: int = 0


class EmailAnalytics(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    campaigns: int = 0
    total_recipients: int = 0
    sent: int = 0
    failed: int = 0
    pending: int = 0
    skipped: int = 0
    delivery_rate: float = 0.0


class VerificationAnalytics(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    total_attempts: int = 0
    valid: int = 0
    revoked: int = 0
    invalid: int = 0
    not_found: int = 0


class DatasetAnalytics(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    total: int = 0
    validated: int = 0
    invalid: int = 0
    pending: int = 0


class TimeSeriesPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    date: str
    count: int = 0


class TimeSeriesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    metric: str
    interval: str
    points: List[TimeSeriesPoint] = Field(default_factory=list)
    total: int = 0


class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    action: str
    entity_type: str
    entity_id: Optional[UUID] = None
    project_id: Optional[UUID] = None
    project_name: Optional[str] = None
    description: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    items: List[RecentActivity] = Field(default_factory=list)
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 1


class ProjectAnalyticsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    project_id: UUID
    project_name: str
    summary: DashboardSummary
    certificates: CertificateAnalytics
    emails: EmailAnalytics
    verifications: VerificationAnalytics
    datasets: DatasetAnalytics
    recent_activity: List[RecentActivity] = Field(default_factory=list)
