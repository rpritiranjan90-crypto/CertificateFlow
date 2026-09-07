"""Analytics aggregation and operational metrics service."""
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple
from uuid import UUID

from sqlalchemy import func, select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import ActivityLog
from app.models.certificate import Certificate
from app.models.certificate_verification_log import CertificateVerificationLog
from app.models.dataset import Dataset
from app.models.email_campaign import EmailCampaign
from app.models.email_delivery import EmailDelivery
from app.models.project import Project
from app.models.template import Template
from app.schemas.analytics import (
    ActivityListResponse,
    CertificateAnalytics,
    DashboardSummary,
    DatasetAnalytics,
    EmailAnalytics,
    ProjectAnalyticsResponse,
    RecentActivity,
    TimeSeriesPoint,
    TimeSeriesResponse,
    VerificationAnalytics,
)


async def verify_project_ownership(
    session: AsyncSession, project_id: UUID, user_id: UUID
) -> Project:
    """Verify that project exists and belongs to the authenticated user."""
    stmt = select(Project).where(Project.id == project_id, Project.user_id == user_id)
    res = await session.execute(stmt)
    project = res.scalar_one_or_none()
    if not project:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found or access denied.",
        )
    return project


async def log_activity_event(
    session: AsyncSession,
    user_id: Optional[UUID],
    project_id: Optional[UUID],
    action: str,
    entity_type: str,
    entity_id: Optional[UUID],
    description: str,
    metadata: Optional[dict] = None,
) -> ActivityLog:
    """Record an operational audit event."""
    log = ActivityLog(
        user_id=user_id,
        project_id=project_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description,
        activity_metadata=metadata or {},
    )
    session.add(log)
    try:
        await session.commit()
        await session.refresh(log)
    except Exception:
        await session.rollback()
    return log


async def get_user_dashboard_summary(
    session: AsyncSession, user_id: UUID
) -> DashboardSummary:
    """Calculate aggregated dashboard KPI summary across all user projects."""
    # 1. Fetch user project IDs
    stmt_p = select(Project.id).where(Project.user_id == user_id)
    res_p = await session.execute(stmt_p)
    project_ids = [row[0] for row in res_p.fetchall()]
    project_count = len(project_ids)

    if not project_ids:
        return DashboardSummary(projects=0)

    # 2. Aggregate Templates
    stmt_tmpl = select(func.count(Template.id)).where(Template.project_id.in_(project_ids))
    template_count = (await session.execute(stmt_tmpl)).scalar() or 0

    # 3. Aggregate Datasets
    stmt_ds = select(func.count(Dataset.id)).where(Dataset.project_id.in_(project_ids))
    dataset_count = (await session.execute(stmt_ds)).scalar() or 0

    # 4. Aggregate Certificates
    stmt_cert = select(
        func.count(Certificate.id),
        func.count().filter(Certificate.verification_status == "valid"),
        func.count().filter(Certificate.verification_status == "revoked"),
    ).where(Certificate.project_id.in_(project_ids))
    cert_res = (await session.execute(stmt_cert)).one()
    cert_total, cert_valid, cert_revoked = cert_res[0] or 0, cert_res[1] or 0, cert_res[2] or 0

    # 5. Aggregate Email Campaigns & Deliveries
    stmt_camp = select(func.count(EmailCampaign.id)).where(EmailCampaign.project_id.in_(project_ids))
    camp_count = (await session.execute(stmt_camp)).scalar() or 0

    stmt_del = (
        select(
            func.count().filter(EmailDelivery.status == "sent"),
            func.count().filter(EmailDelivery.status == "failed"),
        )
        .join(EmailCampaign, EmailDelivery.campaign_id == EmailCampaign.id)
        .where(EmailCampaign.project_id.in_(project_ids))
    )
    del_res = (await session.execute(stmt_del)).one()
    emails_sent, emails_failed = del_res[0] or 0, del_res[1] or 0
    total_delivered_attempts = emails_sent + emails_failed
    email_delivery_rate = (
        round((emails_sent / total_delivered_attempts) * 100.0, 2)
        if total_delivered_attempts > 0
        else 0.0
    )

    # 6. Aggregate Verifications
    stmt_ver = select(
        func.count(CertificateVerificationLog.id),
        func.count().filter(CertificateVerificationLog.verification_result == "valid"),
        func.count().filter(CertificateVerificationLog.verification_result == "revoked"),
    ).where(CertificateVerificationLog.project_id.in_(project_ids))
    ver_res = (await session.execute(stmt_ver)).one()
    ver_total, ver_valid, ver_revoked = ver_res[0] or 0, ver_res[1] or 0, ver_res[2] or 0

    return DashboardSummary(
        projects=project_count,
        templates=template_count,
        datasets=dataset_count,
        certificates=cert_total,
        valid_certificates=cert_valid,
        revoked_certificates=cert_revoked,
        email_campaigns=camp_count,
        emails_sent=emails_sent,
        emails_failed=emails_failed,
        email_delivery_rate=email_delivery_rate,
        verification_attempts=ver_total,
        successful_verifications=ver_valid,
        revoked_verifications=ver_revoked,
    )


async def get_project_analytics(
    session: AsyncSession, project: Project
) -> ProjectAnalyticsResponse:
    """Calculate full project-scoped analytics."""
    project_id = project.id
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())
    month_start = today_start.replace(day=1)

    # 1. Templates & Datasets
    stmt_tmpl = select(func.count(Template.id)).where(Template.project_id == project_id)
    template_count = (await session.execute(stmt_tmpl)).scalar() or 0

    stmt_ds = select(
        func.count(Dataset.id),
        func.count().filter(Dataset.status == "validated"),
        func.count().filter(Dataset.status == "invalid"),
        func.count().filter(Dataset.status == "pending"),
    ).where(Dataset.project_id == project_id)
    ds_res = (await session.execute(stmt_ds)).one()
    ds_total, ds_valid, ds_invalid, ds_pending = (
        ds_res[0] or 0,
        ds_res[1] or 0,
        ds_res[2] or 0,
        ds_res[3] or 0,
    )

    # 2. Certificates
    stmt_cert = select(
        func.count(Certificate.id),
        func.count().filter(Certificate.verification_status == "valid"),
        func.count().filter(Certificate.verification_status == "revoked"),
        func.count().filter(Certificate.created_at >= today_start),
        func.count().filter(Certificate.created_at >= week_start),
        func.count().filter(Certificate.created_at >= month_start),
    ).where(Certificate.project_id == project_id)
    cert_res = (await session.execute(stmt_cert)).one()
    (
        cert_total,
        cert_valid,
        cert_revoked,
        cert_today,
        cert_week,
        cert_month,
    ) = (
        cert_res[0] or 0,
        cert_res[1] or 0,
        cert_res[2] or 0,
        cert_res[3] or 0,
        cert_res[4] or 0,
        cert_res[5] or 0,
    )

    # 3. Emails
    stmt_camp = select(func.count(EmailCampaign.id)).where(EmailCampaign.project_id == project_id)
    camp_count = (await session.execute(stmt_camp)).scalar() or 0

    stmt_del = (
        select(
            func.count(EmailDelivery.id),
            func.count().filter(EmailDelivery.status == "sent"),
            func.count().filter(EmailDelivery.status == "failed"),
            func.count().filter(EmailDelivery.status == "pending"),
            func.count().filter(EmailDelivery.status == "skipped"),
        )
        .join(EmailCampaign, EmailDelivery.campaign_id == EmailCampaign.id)
        .where(EmailCampaign.project_id == project_id)
    )
    del_res = (await session.execute(stmt_del)).one()
    (
        email_recipients,
        email_sent,
        email_failed,
        email_pending,
        email_skipped,
    ) = (
        del_res[0] or 0,
        del_res[1] or 0,
        del_res[2] or 0,
        del_res[3] or 0,
        del_res[4] or 0,
    )
    email_delivered_attempts = email_sent + email_failed
    email_delivery_rate = (
        round((email_sent / email_delivered_attempts) * 100.0, 2)
        if email_delivered_attempts > 0
        else 0.0
    )

    # 4. Verifications
    stmt_ver = select(
        func.count(CertificateVerificationLog.id),
        func.count().filter(CertificateVerificationLog.verification_result == "valid"),
        func.count().filter(CertificateVerificationLog.verification_result == "revoked"),
        func.count().filter(CertificateVerificationLog.verification_result == "invalid"),
        func.count().filter(CertificateVerificationLog.verification_result == "not_found"),
    ).where(CertificateVerificationLog.project_id == project_id)
    ver_res = (await session.execute(stmt_ver)).one()
    (
        ver_total,
        ver_valid,
        ver_revoked,
        ver_invalid,
        ver_not_found,
    ) = (
        ver_res[0] or 0,
        ver_res[1] or 0,
        ver_res[2] or 0,
        ver_res[3] or 0,
        ver_res[4] or 0,
    )

    # 5. Recent Activity
    act_resp = await get_recent_activities(
        session=session,
        user_id=project.user_id,
        project_id=project_id,
        page=1,
        page_size=10,
    )

    summary = DashboardSummary(
        projects=1,
        templates=template_count,
        datasets=ds_total,
        certificates=cert_total,
        valid_certificates=cert_valid,
        revoked_certificates=cert_revoked,
        email_campaigns=camp_count,
        emails_sent=email_sent,
        emails_failed=email_failed,
        email_delivery_rate=email_delivery_rate,
        verification_attempts=ver_total,
        successful_verifications=ver_valid,
        revoked_verifications=ver_revoked,
    )

    return ProjectAnalyticsResponse(
        project_id=project_id,
        project_name=project.name,
        summary=summary,
        certificates=CertificateAnalytics(
            total=cert_total,
            valid=cert_valid,
            revoked=cert_revoked,
            generated_today=cert_today,
            generated_this_week=cert_week,
            generated_this_month=cert_month,
        ),
        emails=EmailAnalytics(
            campaigns=camp_count,
            total_recipients=email_recipients,
            sent=email_sent,
            failed=email_failed,
            pending=email_pending,
            skipped=email_skipped,
            delivery_rate=email_delivery_rate,
        ),
        verifications=VerificationAnalytics(
            total_attempts=ver_total,
            valid=ver_valid,
            revoked=ver_revoked,
            invalid=ver_invalid,
            not_found=ver_not_found,
        ),
        datasets=DatasetAnalytics(
            total=ds_total,
            validated=ds_valid,
            invalid=ds_invalid,
            pending=ds_pending,
        ),
        recent_activity=act_resp.items,
    )


async def get_time_series_trend(
    session: AsyncSession,
    user_id: UUID,
    project_id: Optional[UUID] = None,
    metric: str = "certificates",
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    interval: str = "daily",
) -> TimeSeriesResponse:
    """Calculate grouped time series points for certificates, emails, or verifications."""
    now = datetime.now(timezone.utc)
    if end_date is None:
        end_date = now
    elif end_date.tzinfo is None:
        end_date = end_date.replace(tzinfo=timezone.utc)

    if start_date is None:
        start_date = end_date - timedelta(days=30)
    elif start_date.tzinfo is None:
        start_date = start_date.replace(tzinfo=timezone.utc)

    # Validate date range
    if start_date > end_date:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_date cannot be greater than end_date.",
        )

    if (end_date - start_date).days > 366:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Date range cannot exceed 366 days.",
        )

    # Determine interval mapping
    interval_clean = interval.lower()
    if interval_clean in ("daily", "day"):
        trunc_unit = "day"
        date_format = "%Y-%m-%d"
        step = timedelta(days=1)
    elif interval_clean in ("weekly", "week"):
        trunc_unit = "week"
        date_format = "%Y-%m-%d"
        step = timedelta(weeks=1)
    elif interval_clean in ("monthly", "month"):
        trunc_unit = "month"
        date_format = "%Y-%m"
        step = timedelta(days=30)
    else:
        trunc_unit = "day"
        date_format = "%Y-%m-%d"
        step = timedelta(days=1)

    # Project scope restriction
    if project_id:
        target_project_ids = [project_id]
    else:
        stmt_p = select(Project.id).where(Project.user_id == user_id)
        res_p = await session.execute(stmt_p)
        target_project_ids = [row[0] for row in res_p.fetchall()]

    if not target_project_ids:
        return TimeSeriesResponse(metric=metric, interval=trunc_unit, points=[], total=0)

    # Build SQL aggregation based on metric
    trunc_col = func.date_trunc(trunc_unit, Certificate.created_at).label("bucket")
    if metric == "certificates":
        query = (
            select(
                func.date_trunc(trunc_unit, Certificate.created_at).label("bucket"),
                func.count(Certificate.id).label("count"),
            )
            .where(
                Certificate.project_id.in_(target_project_ids),
                Certificate.created_at >= start_date,
                Certificate.created_at <= end_date,
            )
            .group_by("bucket")
            .order_by("bucket")
        )
    elif metric == "emails":
        query = (
            select(
                func.date_trunc(trunc_unit, EmailDelivery.sent_at).label("bucket"),
                func.count(EmailDelivery.id).label("count"),
            )
            .join(EmailCampaign, EmailDelivery.campaign_id == EmailCampaign.id)
            .where(
                EmailCampaign.project_id.in_(target_project_ids),
                EmailDelivery.status == "sent",
                EmailDelivery.sent_at.isnot(None),
                EmailDelivery.sent_at >= start_date,
                EmailDelivery.sent_at <= end_date,
            )
            .group_by("bucket")
            .order_by("bucket")
        )
    elif metric == "verifications":
        query = (
            select(
                func.date_trunc(trunc_unit, CertificateVerificationLog.created_at).label("bucket"),
                func.count(CertificateVerificationLog.id).label("count"),
            )
            .where(
                CertificateVerificationLog.project_id.in_(target_project_ids),
                CertificateVerificationLog.created_at >= start_date,
                CertificateVerificationLog.created_at <= end_date,
            )
            .group_by("bucket")
            .order_by("bucket")
        )
    else:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported metric '{metric}'. Choose certificates, emails, or verifications.",
        )

    res = await session.execute(query)
    raw_data = {row.bucket.strftime(date_format): row.count for row in res.fetchall() if row.bucket}

    # Generate continuous zero-filled timeline
    points: List[TimeSeriesPoint] = []
    current = start_date
    total_count = 0

    while current <= end_date + timedelta(seconds=1):
        d_str = current.strftime(date_format)
        if not any(p.date == d_str for p in points):
            cnt = raw_data.get(d_str, 0)
            points.append(TimeSeriesPoint(date=d_str, count=cnt))
            total_count += cnt
        current += step

    return TimeSeriesResponse(
        metric=metric,
        interval=trunc_unit,
        points=points,
        total=total_count,
    )


async def get_recent_activities(
    session: AsyncSession,
    user_id: UUID,
    project_id: Optional[UUID] = None,
    page: int = 1,
    page_size: int = 20,
) -> ActivityListResponse:
    """Retrieve paginated activity logs with graceful system table synthesis fallback."""
    if page < 1:
        page = 1
    if page_size < 1 or page_size > 100:
        page_size = 20

    offset = (page - 1) * page_size

    # 1. Fetch from ActivityLog table
    stmt = (
        select(ActivityLog, Project.name.label("project_name"))
        .outerjoin(Project, ActivityLog.project_id == Project.id)
        .order_by(desc(ActivityLog.created_at))
    )

    count_stmt = select(func.count(ActivityLog.id))

    if project_id:
        stmt = stmt.where(ActivityLog.project_id == project_id)
        count_stmt = count_stmt.where(ActivityLog.project_id == project_id)
    else:
        # User scope: activities directly tagged with user_id or in user's projects
        stmt_p = select(Project.id).where(Project.user_id == user_id)
        res_p = await session.execute(stmt_p)
        u_pids = [row[0] for row in res_p.fetchall()]
        stmt = stmt.where(
            (ActivityLog.user_id == user_id) | (ActivityLog.project_id.in_(u_pids))
        )
        count_stmt = count_stmt.where(
            (ActivityLog.user_id == user_id) | (ActivityLog.project_id.in_(u_pids))
        )

    total_logs = (await session.execute(count_stmt)).scalar() or 0

    if total_logs > 0:
        stmt = stmt.offset(offset).limit(page_size)
        res = await session.execute(stmt)
        items: List[RecentActivity] = []
        for log_obj, p_name in res.fetchall():
            items.append(
                RecentActivity(
                    id=log_obj.id,
                    action=log_obj.action,
                    entity_type=log_obj.entity_type,
                    entity_id=log_obj.entity_id,
                    project_id=log_obj.project_id,
                    project_name=p_name,
                    description=log_obj.description,
                    created_at=log_obj.created_at,
                )
            )
        total_pages = max(1, (total_logs + page_size - 1) // page_size)
        return ActivityListResponse(
            items=items,
            total=total_logs,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    # 2. Fallback: Synthesize recent events from system tables for historical data
    synth_items: List[RecentActivity] = []
    
    # Check verification logs
    stmt_v = (
        select(CertificateVerificationLog, Project.name.label("project_name"))
        .outerjoin(Project, CertificateVerificationLog.project_id == Project.id)
        .order_by(desc(CertificateVerificationLog.created_at))
        .limit(page_size)
    )
    if project_id:
        stmt_v = stmt_v.where(CertificateVerificationLog.project_id == project_id)
    else:
        stmt_p = select(Project.id).where(Project.user_id == user_id)
        res_p = await session.execute(stmt_p)
        u_pids = [row[0] for row in res_p.fetchall()]
        if u_pids:
            stmt_v = stmt_v.where(CertificateVerificationLog.project_id.in_(u_pids))
        else:
            return ActivityListResponse(items=[], total=0, page=page, page_size=page_size, total_pages=1)

    v_res = await session.execute(stmt_v)
    for v_log, p_name in v_res.fetchall():
        synth_items.append(
            RecentActivity(
                id=v_log.id,
                action=f"CERTIFICATE_VERIFIED_{v_log.verification_result.upper()}",
                entity_type="certificate_verification",
                entity_id=v_log.certificate_id,
                project_id=v_log.project_id,
                project_name=p_name,
                description=f"Certificate verification attempt ({v_log.verification_method.upper()}): {v_log.verification_result}",
                created_at=v_log.created_at,
            )
        )

    # Check recent campaigns
    stmt_c = (
        select(EmailCampaign, Project.name.label("project_name"))
        .outerjoin(Project, EmailCampaign.project_id == Project.id)
        .order_by(desc(EmailCampaign.created_at))
        .limit(page_size)
    )
    if project_id:
        stmt_c = stmt_c.where(EmailCampaign.project_id == project_id)
    else:
        stmt_c = stmt_c.where(EmailCampaign.project_id.in_(u_pids))
    c_res = await session.execute(stmt_c)
    for camp, p_name in c_res.fetchall():
        synth_items.append(
            RecentActivity(
                id=camp.id,
                action=f"EMAIL_CAMPAIGN_{camp.status.upper()}",
                entity_type="email_campaign",
                entity_id=camp.id,
                project_id=camp.project_id,
                project_name=p_name,
                description=f"Email campaign '{camp.name}' status: {camp.status}",
                created_at=camp.created_at,
            )
        )

    # Check recent certificates
    stmt_crt = (
        select(Certificate, Project.name.label("project_name"))
        .outerjoin(Project, Certificate.project_id == Project.id)
        .order_by(desc(Certificate.created_at))
        .limit(page_size)
    )
    if project_id:
        stmt_crt = stmt_crt.where(Certificate.project_id == project_id)
    else:
        stmt_crt = stmt_crt.where(Certificate.project_id.in_(u_pids))
    crt_res = await session.execute(stmt_crt)
    for crt, p_name in crt_res.fetchall():
        action_name = "CERTIFICATE_REVOKED" if crt.verification_status == "revoked" else "CERTIFICATE_GENERATED"
        synth_items.append(
            RecentActivity(
                id=crt.id,
                action=action_name,
                entity_type="certificate",
                entity_id=crt.id,
                project_id=crt.project_id,
                project_name=p_name,
                description=f"Certificate {crt.certificate_id} for {crt.recipient_name} ({crt.verification_status})",
                created_at=crt.created_at,
            )
        )

    # Sort merged synthetic items by created_at desc
    synth_items.sort(key=lambda x: x.created_at, reverse=True)
    paged_items = synth_items[offset : offset + page_size]
    total_synth = len(synth_items)
    total_pages = max(1, (total_synth + page_size - 1) // page_size)

    return ActivityListResponse(
        items=paged_items,
        total=total_synth,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
