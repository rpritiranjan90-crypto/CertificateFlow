"""Analytics and Reporting API endpoints."""
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from fastapi.responses import Response as FastAPIResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.analytics import (
    ActivityListResponse,
    CertificateAnalytics,
    DashboardSummary,
    EmailAnalytics,
    ProjectAnalyticsResponse,
    TimeSeriesResponse,
    VerificationAnalytics,
)
from app.services.analytics import (
    get_project_analytics,
    get_recent_activities,
    get_time_series_trend,
    get_user_dashboard_summary,
    verify_project_ownership,
)
from app.services.reporting import (
    generate_certificate_report_csv,
    generate_email_delivery_report_csv,
    generate_verification_report_csv,
)

router = APIRouter()


# ---------------------------------------------------------------------------
# Global Dashboard Endpoints (Authenticated User Scope)
# ---------------------------------------------------------------------------

@router.get(
    "/dashboard/summary",
    response_model=DashboardSummary,
    summary="Get user global dashboard KPI summary",
)
async def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> DashboardSummary:
    """Retrieve operational KPI metrics aggregated across all projects owned by the user."""
    return await get_user_dashboard_summary(session=session, user_id=current_user.id)


@router.get(
    "/dashboard/activity",
    response_model=ActivityListResponse,
    summary="Get user global recent activity",
)
async def get_dashboard_activity(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> ActivityListResponse:
    """Retrieve paginated activity logs across all user projects."""
    return await get_recent_activities(
        session=session,
        user_id=current_user.id,
        project_id=None,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/dashboard/certificates/trend",
    response_model=TimeSeriesResponse,
    summary="Get certificate generation time series trend",
)
async def get_certificates_trend(
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    interval: str = Query(default="daily", pattern="^(daily|day|weekly|week|monthly|month)$"),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> TimeSeriesResponse:
    """Retrieve time-bucketed certificate generation counts over a date range."""
    return await get_time_series_trend(
        session=session,
        user_id=current_user.id,
        project_id=None,
        metric="certificates",
        start_date=start_date,
        end_date=end_date,
        interval=interval,
    )


@router.get(
    "/dashboard/emails/trend",
    response_model=TimeSeriesResponse,
    summary="Get email delivery time series trend",
)
async def get_emails_trend(
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    interval: str = Query(default="daily", pattern="^(daily|day|weekly|week|monthly|month)$"),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> TimeSeriesResponse:
    """Retrieve time-bucketed email delivery counts over a date range."""
    return await get_time_series_trend(
        session=session,
        user_id=current_user.id,
        project_id=None,
        metric="emails",
        start_date=start_date,
        end_date=end_date,
        interval=interval,
    )


@router.get(
    "/dashboard/verifications/trend",
    response_model=TimeSeriesResponse,
    summary="Get verification attempts time series trend",
)
async def get_verifications_trend(
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    interval: str = Query(default="daily", pattern="^(daily|day|weekly|week|monthly|month)$"),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> TimeSeriesResponse:
    """Retrieve time-bucketed certificate verification attempts over a date range."""
    return await get_time_series_trend(
        session=session,
        user_id=current_user.id,
        project_id=None,
        metric="verifications",
        start_date=start_date,
        end_date=end_date,
        interval=interval,
    )


# ---------------------------------------------------------------------------
# Project-Scoped Analytics Endpoints
# ---------------------------------------------------------------------------

@router.get(
    "/projects/{projectId}/analytics",
    response_model=ProjectAnalyticsResponse,
    summary="Get comprehensive project analytics",
)
async def get_project_analytics_endpoint(
    projectId: UUID,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> ProjectAnalyticsResponse:
    """Retrieve full analytics suite scoped to a specific project owned by the caller."""
    project = await verify_project_ownership(
        session=session, project_id=projectId, user_id=current_user.id
    )
    return await get_project_analytics(session=session, project=project)


@router.get(
    "/projects/{projectId}/analytics/certificates",
    response_model=CertificateAnalytics,
    summary="Get project certificate statistics",
)
async def get_project_certificates_endpoint(
    projectId: UUID,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> CertificateAnalytics:
    """Retrieve certificate statistics for a project."""
    project = await verify_project_ownership(
        session=session, project_id=projectId, user_id=current_user.id
    )
    res = await get_project_analytics(session=session, project=project)
    return res.certificates


@router.get(
    "/projects/{projectId}/analytics/emails",
    response_model=EmailAnalytics,
    summary="Get project email delivery statistics",
)
async def get_project_emails_endpoint(
    projectId: UUID,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> EmailAnalytics:
    """Retrieve email campaign and delivery statistics for a project."""
    project = await verify_project_ownership(
        session=session, project_id=projectId, user_id=current_user.id
    )
    res = await get_project_analytics(session=session, project=project)
    return res.emails


@router.get(
    "/projects/{projectId}/analytics/verifications",
    response_model=VerificationAnalytics,
    summary="Get project verification statistics",
)
async def get_project_verifications_endpoint(
    projectId: UUID,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> VerificationAnalytics:
    """Retrieve verification breakdown statistics for a project."""
    project = await verify_project_ownership(
        session=session, project_id=projectId, user_id=current_user.id
    )
    res = await get_project_analytics(session=session, project=project)
    return res.verifications


@router.get(
    "/projects/{projectId}/analytics/activity",
    response_model=ActivityListResponse,
    summary="Get project-scoped activity logs",
)
async def get_project_activity_endpoint(
    projectId: UUID,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> ActivityListResponse:
    """Retrieve paginated activity logs for a specific project."""
    project = await verify_project_ownership(
        session=session, project_id=projectId, user_id=current_user.id
    )
    return await get_recent_activities(
        session=session,
        user_id=current_user.id,
        project_id=project.id,
        page=page,
        page_size=page_size,
    )


# ---------------------------------------------------------------------------
# Project Report Export Endpoints
# ---------------------------------------------------------------------------

@router.get(
    "/projects/{projectId}/reports/certificates",
    summary="Export certificates report CSV",
)
async def export_certificates_report(
    projectId: UUID,
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    format: str = Query(default="csv", pattern="^(csv)$"),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> FastAPIResponse:
    """Download a CSV report of generated certificates for the project."""
    project = await verify_project_ownership(
        session=session, project_id=projectId, user_id=current_user.id
    )
    csv_data = await generate_certificate_report_csv(
        session=session,
        project_id=project.id,
        start_date=start_date,
        end_date=end_date,
    )
    filename = f"certificates_report_{project.id}_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.csv"
    return FastAPIResponse(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get(
    "/projects/{projectId}/reports/email-deliveries",
    summary="Export email deliveries report CSV",
)
async def export_email_deliveries_report(
    projectId: UUID,
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    format: str = Query(default="csv", pattern="^(csv)$"),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> FastAPIResponse:
    """Download a CSV report of email campaign deliveries for the project."""
    project = await verify_project_ownership(
        session=session, project_id=projectId, user_id=current_user.id
    )
    csv_data = await generate_email_delivery_report_csv(
        session=session,
        project_id=project.id,
        start_date=start_date,
        end_date=end_date,
    )
    filename = f"email_deliveries_report_{project.id}_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.csv"
    return FastAPIResponse(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get(
    "/projects/{projectId}/reports/verifications",
    summary="Export verification history report CSV",
)
async def export_verifications_report(
    projectId: UUID,
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    format: str = Query(default="csv", pattern="^(csv)$"),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> FastAPIResponse:
    """Download a CSV report of certificate verification logs for the project."""
    project = await verify_project_ownership(
        session=session, project_id=projectId, user_id=current_user.id
    )
    csv_data = await generate_verification_report_csv(
        session=session,
        project_id=project.id,
        start_date=start_date,
        end_date=end_date,
    )
    filename = f"verifications_report_{project.id}_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.csv"
    return FastAPIResponse(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
