"""Email Provider & Bulk Email Campaign REST API Endpoints."""
import os
import uuid
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow
from app.models.template import Template
from app.models.certificate import Certificate
from app.models.email_provider_config import EmailProviderConfig
from app.models.email_campaign import EmailCampaign
from app.models.email_delivery import EmailDelivery
from app.schemas.email_campaign import (
    EmailProviderConfigRequest,
    EmailProviderConfigResponse,
    EmailProviderTestRequest,
    EmailProviderTestResponse,
    CreateEmailCampaignRequest,
    EmailCampaignResponse,
    EmailCampaignListResponse,
    EmailDeliveryResponse,
    EmailDeliveryListResponse,
    EmailPreviewRequest,
    EmailPreviewResponse,
    EmailColumnSuggestionResponse,
)
from app.services.generation import verify_project_ownership
from app.services.email_crypto import encrypt_secret
from app.services.email_sender import test_smtp_connection
from app.services.email_campaign import (
    suggest_email_column,
    substitute_template_variables,
    create_email_campaign_record,
    execute_campaign_send,
    retry_failed_deliveries,
    cancel_email_campaign,
)
from app.core.logging import logger

router = APIRouter()


# ==============================================================================
# SMTP Provider Settings Endpoints
# ==============================================================================

@router.post(
    "/projects/{project_id}/email-provider",
    response_model=EmailProviderConfigResponse,
    status_code=status.HTTP_200_OK,
    summary="Save or update SMTP email provider settings",
)
async def save_email_provider_config(
    project_id: uuid.UUID,
    payload: EmailProviderConfigRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Saves or updates SMTP configuration. Encrypts password securely at rest."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(EmailProviderConfig).where(EmailProviderConfig.project_id == project_id)
    res = await db.execute(stmt)
    config = res.scalar_one_or_none()

    encrypted_pwd = None
    if payload.password:
        encrypted_pwd = encrypt_secret(payload.password)

    if not config:
        config = EmailProviderConfig(
            project_id=project_id,
            provider_type=payload.provider_type,
            host=payload.host,
            port=payload.port,
            username=payload.username,
            encrypted_password=encrypted_pwd,
            use_tls=payload.use_tls,
            from_email=payload.from_email,
            from_name=payload.from_name,
            reply_to=payload.reply_to,
            enabled=payload.enabled,
        )
        db.add(config)
    else:
        config.provider_type = payload.provider_type
        config.host = payload.host
        config.port = payload.port
        config.username = payload.username
        if encrypted_pwd is not None:
            config.encrypted_password = encrypted_pwd
        config.use_tls = payload.use_tls
        config.from_email = payload.from_email
        config.from_name = payload.from_name
        config.reply_to = payload.reply_to
        config.enabled = payload.enabled

    await db.commit()
    await db.refresh(config)
    return config


@router.get(
    "/projects/{project_id}/email-provider",
    response_model=Optional[EmailProviderConfigResponse],
    summary="Get configured SMTP provider details (without credentials)",
)
async def get_email_provider_config(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieves safe SMTP configuration metadata. Passwords are never returned."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(EmailProviderConfig).where(EmailProviderConfig.project_id == project_id)
    res = await db.execute(stmt)
    config = res.scalar_one_or_none()
    return config


@router.post(
    "/projects/{project_id}/email-provider/test",
    response_model=EmailProviderTestResponse,
    summary="Test SMTP connection by sending a verification message",
)
async def test_email_provider(
    project_id: uuid.UUID,
    payload: EmailProviderTestRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Tests the configured SMTP settings with a real or mocked delivery attempt."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(EmailProviderConfig).where(EmailProviderConfig.project_id == project_id)
    res = await db.execute(stmt)
    config = res.scalar_one_or_none()
    if not config:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email provider is not configured for this project.",
        )

    success, err_msg = test_smtp_connection(config, payload.test_recipient)
    if not success:
        return EmailProviderTestResponse(success=False, message=err_msg or "Failed to establish SMTP connection.")
    return EmailProviderTestResponse(success=True, message=f"Test message sent successfully to {payload.test_recipient}.")


# ==============================================================================
# Email Column Suggestion Endpoint
# ==============================================================================

@router.get(
    "/projects/{project_id}/datasets/{dataset_id}/email-columns",
    response_model=EmailColumnSuggestionResponse,
    summary="Suggest candidate recipient email columns from dataset headers",
)
async def get_email_column_suggestions(
    project_id: uuid.UUID,
    dataset_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Inspects dataset headers and returns automatically detected email columns."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(Dataset).where(Dataset.id == dataset_id, Dataset.project_id == project_id)
    res = await db.execute(stmt)
    dataset = res.scalar_one_or_none()
    if not dataset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset not found in this project.")

    headers = dataset.headers or []
    suggested = suggest_email_column(headers)
    return EmailColumnSuggestionResponse(suggested_column=suggested, all_headers=headers)


# ==============================================================================
# Email Campaign CRUD & Preview Endpoints
# ==============================================================================

@router.post(
    "/projects/{project_id}/email-campaigns",
    response_model=EmailCampaignResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new email campaign draft",
)
async def create_email_campaign(
    project_id: uuid.UUID,
    payload: CreateEmailCampaignRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Creates an email campaign draft and binds valid recipient deliveries."""
    campaign = await create_email_campaign_record(
        session=db,
        project_id=project_id,
        user_id=current_user.id,
        name=payload.name,
        dataset_id=payload.dataset_id,
        recipient_email_column=payload.recipient_email_column,
        subject=payload.subject,
        body_html=payload.body_html,
        body_text=payload.body_text,
        template_id=payload.template_id,
    )
    return campaign


@router.get(
    "/projects/{project_id}/email-campaigns",
    response_model=EmailCampaignListResponse,
    summary="List all email campaigns for a project",
)
async def list_email_campaigns(
    project_id: uuid.UUID,
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    status: Optional[str] = Query(None, description="Filter by campaign status"),
    search: Optional[str] = Query(None, description="Search campaign name or subject"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Returns paginated list of email campaigns in the project."""
    await verify_project_ownership(db, project_id, current_user.id)

    query = select(EmailCampaign).where(EmailCampaign.project_id == project_id)

    if status:
        query = query.where(EmailCampaign.status == status.strip().lower())
    if search:
        search_term = f"%{search.strip()}%"
        query = query.where(
            or_(
                EmailCampaign.name.ilike(search_term),
                EmailCampaign.subject.ilike(search_term),
            )
        )

    count_stmt = select(func.count()).select_from(query.subquery())
    total_res = await db.execute(count_stmt)
    total = total_res.scalar_one()

    offset = (page - 1) * page_size
    query = query.order_by(EmailCampaign.created_at.desc()).offset(offset).limit(page_size)
    res = await db.execute(query)
    campaigns = list(res.scalars().all())

    return EmailCampaignListResponse(
        campaigns=campaigns,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/projects/{project_id}/email-campaigns/{campaign_id}",
    response_model=EmailCampaignResponse,
    summary="Get email campaign details and summary metrics",
)
async def get_email_campaign(
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieves metadata and current progress for a specific email campaign."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(EmailCampaign).where(
        EmailCampaign.id == campaign_id,
        EmailCampaign.project_id == project_id,
    )
    res = await db.execute(stmt)
    campaign = res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found in this project.")
    return campaign


@router.post(
    "/projects/{project_id}/email-campaigns/preview",
    response_model=EmailPreviewResponse,
    summary="Preview rendered email body and variables for a sample row",
)
async def preview_email_campaign(
    project_id: uuid.UUID,
    payload: EmailPreviewRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generates a live preview of subject and HTML body substituted with sample row variables."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt_ds = select(Dataset).where(Dataset.id == payload.dataset_id, Dataset.project_id == project_id)
    res_ds = await db.execute(stmt_ds)
    dataset = res_ds.scalar_one_or_none()
    if not dataset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset not found in this project.")

    # Fetch valid rows
    stmt_rows = (
        select(DatasetRow)
        .where(DatasetRow.dataset_id == payload.dataset_id, DatasetRow.validation_status == "valid")
        .order_by(DatasetRow.row_number.asc())
    )
    res_rows = await db.execute(stmt_rows)
    valid_rows = list(res_rows.scalars().all())
    if not valid_rows:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No valid rows in dataset to preview.")

    idx = min(payload.row_index, len(valid_rows) - 1)
    target_row = valid_rows[idx]
    row_data = target_row.row_data or {}

    # Find certificate if exists
    stmt_cert = select(Certificate).where(
        Certificate.project_id == project_id,
        Certificate.dataset_row_id == target_row.id,
        Certificate.status == "generated",
    )
    if payload.template_id:
        stmt_cert = stmt_cert.where(Certificate.template_id == payload.template_id)
    res_cert = await db.execute(stmt_cert)
    cert = res_cert.scalar_one_or_none()

    # Build substitution variables
    variables = dict(row_data)
    mapping = dataset.column_mapping or {}
    for col_header, target_field in mapping.items():
        if col_header in row_data:
            variables[target_field] = row_data[col_header]

    if cert:
        variables["certificate_id"] = cert.certificate_id
        variables["recipient_name"] = cert.recipient_name

    raw_email = str(row_data.get(payload.recipient_email_column, "recipient@example.com")).strip()
    recipient_name = variables.get("recipient_name") or "Recipient"

    rendered_subject = substitute_template_variables(payload.subject, variables)
    rendered_body_html = substitute_template_variables(payload.body_html, variables)
    rendered_body_text = substitute_template_variables(payload.body_text or "", variables) if payload.body_text else None

    attachment_filename = f"{cert.certificate_id}.{cert.output_format}" if cert else "certificate_sample.pdf"

    return EmailPreviewResponse(
        recipient_email=raw_email,
        recipient_name=recipient_name,
        subject=rendered_subject,
        body_html=rendered_body_html,
        body_text=rendered_body_text,
        attachment_filename=attachment_filename,
        sample_variables=variables,
    )


# ==============================================================================
# Campaign Execution, Progress, Deliveries, Retry, Cancel & Delete Endpoints
# ==============================================================================

@router.post(
    "/projects/{project_id}/email-campaigns/{campaign_id}/send",
    response_model=EmailCampaignResponse,
    summary="Start bulk delivery for an email campaign",
)
async def send_email_campaign(
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Launches email delivery for all pending deliveries in the campaign."""
    campaign = await execute_campaign_send(
        session=db,
        project_id=project_id,
        campaign_id=campaign_id,
        user_id=current_user.id,
    )
    return campaign


@router.get(
    "/projects/{project_id}/email-campaigns/{campaign_id}/progress",
    response_model=EmailCampaignResponse,
    summary="Get real-time delivery progress metrics for a campaign",
)
async def get_email_campaign_progress(
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Returns current counts of sent, failed, pending, and skipped emails."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(EmailCampaign).where(
        EmailCampaign.id == campaign_id,
        EmailCampaign.project_id == project_id,
    )
    res = await db.execute(stmt)
    campaign = res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found in this project.")
    return campaign


@router.get(
    "/projects/{project_id}/email-campaigns/{campaign_id}/deliveries",
    response_model=EmailDeliveryListResponse,
    summary="List individual delivery statuses for a campaign",
)
async def list_campaign_deliveries(
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    status: Optional[str] = Query(None, description="Filter: pending, sent, failed, skipped"),
    search: Optional[str] = Query(None, description="Search recipient email or name"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Returns paginated delivery logs for this campaign."""
    await verify_project_ownership(db, project_id, current_user.id)

    # Verify campaign exists
    stmt_camp = select(EmailCampaign).where(
        EmailCampaign.id == campaign_id,
        EmailCampaign.project_id == project_id,
    )
    res_camp = await db.execute(stmt_camp)
    if not res_camp.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found in this project.")

    query = select(EmailDelivery).where(EmailDelivery.campaign_id == campaign_id)

    if status:
        query = query.where(EmailDelivery.status == status.strip().lower())
    if search:
        term = f"%{search.strip()}%"
        query = query.where(
            or_(
                EmailDelivery.recipient_email.ilike(term),
                EmailDelivery.recipient_name.ilike(term),
            )
        )

    count_stmt = select(func.count()).select_from(query.subquery())
    total_res = await db.execute(count_stmt)
    total = total_res.scalar_one()

    offset = (page - 1) * page_size
    query = query.order_by(EmailDelivery.created_at.asc()).offset(offset).limit(page_size)
    res = await db.execute(query)
    deliveries = list(res.scalars().all())

    return EmailDeliveryListResponse(
        deliveries=deliveries,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post(
    "/projects/{project_id}/email-campaigns/{campaign_id}/retry-failed",
    response_model=EmailCampaignResponse,
    summary="Retry sending failed deliveries for a campaign",
)
async def retry_campaign_failed_deliveries(
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Re-attempts delivery only for recipients whose status is 'failed'."""
    campaign = await retry_failed_deliveries(
        session=db,
        project_id=project_id,
        campaign_id=campaign_id,
        user_id=current_user.id,
    )
    return campaign


@router.post(
    "/projects/{project_id}/email-campaigns/{campaign_id}/cancel",
    response_model=EmailCampaignResponse,
    summary="Cancel a running or queued email campaign",
)
async def cancel_campaign(
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Halts an in-progress campaign safely; marks unsent items as skipped."""
    campaign = await cancel_email_campaign(
        session=db,
        project_id=project_id,
        campaign_id=campaign_id,
        user_id=current_user.id,
    )
    return campaign


@router.delete(
    "/projects/{project_id}/email-campaigns/{campaign_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an email campaign record and delivery history",
)
async def delete_email_campaign(
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Deletes campaign record and delivery logs. Does NOT delete generated certificates or datasets."""
    await verify_project_ownership(db, project_id, current_user.id)

    stmt = select(EmailCampaign).where(
        EmailCampaign.id == campaign_id,
        EmailCampaign.project_id == project_id,
    )
    res = await db.execute(stmt)
    campaign = res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found in this project.")

    await db.delete(campaign)
    await db.commit()
    return None
