"""Bulk Email Delivery & Campaign Orchestration Engine."""
import os
import re
import uuid
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from app.models.project import Project
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow
from app.models.template import Template
from app.models.certificate import Certificate
from app.models.email_provider_config import EmailProviderConfig
from app.models.email_campaign import EmailCampaign
from app.models.email_delivery import EmailDelivery
from app.services.email_sender import send_smtp_email, validate_email_address_format
from app.services.generation import verify_project_ownership
from app.core.logging import logger

COMMON_EMAIL_HEADERS = [
    "email",
    "email address",
    "e-mail",
    "recipient email",
    "student email",
    "candidate email",
    "user email",
    "mail",
]

MAX_RETRIES = 5


def suggest_email_column(headers: List[str]) -> Optional[str]:
    """Finds the most likely email address column from a list of spreadsheet headers."""
    if not headers:
        return None
    for header in headers:
        norm = header.strip().lower()
        if norm in COMMON_EMAIL_HEADERS or "email" in norm:
            return header
    return None


def substitute_template_variables(text: str, variables: Dict[str, Any]) -> str:
    """Safely substitutes dynamic placeholder tags (e.g. {{recipient_name}}) in text or HTML."""
    if not text:
        return ""

    result = text
    for key, val in variables.items():
        pattern = re.compile(r"\{\{\s*" + re.escape(str(key)) + r"\s*\}\}", re.IGNORECASE)
        replacement = str(val) if val is not None else ""
        result = pattern.sub(replacement, result)

    # Clean any unresolved double curly brace variables with empty string
    result = re.sub(r"\{\{\s*[\w.-]+\s*\}\}", "", result)
    return result


async def create_email_campaign_record(
    session: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    name: str,
    dataset_id: uuid.UUID,
    recipient_email_column: str,
    subject: str,
    body_html: str,
    body_text: Optional[str] = None,
    template_id: Optional[uuid.UUID] = None,
) -> EmailCampaign:
    """Creates a new email campaign draft and pre-populates delivery records for valid recipients."""
    # 1. Project ownership check
    await verify_project_ownership(session, project_id, user_id)

    # 2. Dataset check
    stmt_ds = select(Dataset).where(Dataset.id == dataset_id, Dataset.project_id == project_id)
    res_ds = await session.execute(stmt_ds)
    dataset = res_ds.scalar_one_or_none()
    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found or does not belong to this project.",
        )

    if dataset.status not in {"validated", "error"} or not dataset.validation_summary:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dataset must be validated before creating an email campaign.",
        )

    # 3. Email column validation
    headers = dataset.headers or []
    if recipient_email_column not in headers:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Selected email column '{recipient_email_column}' does not exist in dataset headers.",
        )

    # 4. Template check if provided
    if template_id:
        stmt_tmpl = select(Template).where(Template.id == template_id, Template.project_id == project_id)
        res_tmpl = await session.execute(stmt_tmpl)
        template = res_tmpl.scalar_one_or_none()
        if not template:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Template not found or does not belong to this project.",
            )

    # 5. Query valid dataset rows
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
            detail="The dataset contains no valid rows for email delivery.",
        )

    # 6. Query matching generated certificates in this project
    stmt_certs = select(Certificate).where(
        Certificate.project_id == project_id,
        Certificate.dataset_id == dataset_id,
        Certificate.status == "generated",
    )
    if template_id:
        stmt_certs = stmt_certs.where(Certificate.template_id == template_id)

    res_certs = await session.execute(stmt_certs)
    certs = list(res_certs.scalars().all())

    # Map certificates by dataset_row_id or recipient name
    cert_by_row_id = {c.dataset_row_id: c for c in certs if c.dataset_row_id}

    # 7. Create EmailCampaign record
    campaign = EmailCampaign(
        project_id=project_id,
        dataset_id=dataset_id,
        template_id=template_id,
        name=name.strip(),
        subject=subject.strip(),
        body_html=body_html.strip(),
        body_text=body_text.strip() if body_text else None,
        recipient_email_column=recipient_email_column.strip(),
        status="draft",
        total_count=len(valid_rows),
        pending_count=len(valid_rows),
        sent_count=0,
        failed_count=0,
        skipped_count=0,
        progress=0.0,
    )
    session.add(campaign)
    await session.commit()
    await session.refresh(campaign)

    # 8. Create EmailDelivery records for each valid row
    mapping = dataset.column_mapping or {}
    recipient_name_col = next((k for k, v in mapping.items() if v == "recipient_name"), None)

    for row in valid_rows:
        row_data = row.row_data or {}
        raw_email = str(row_data.get(recipient_email_column, "")).strip()
        recipient_name = str(row_data.get(recipient_name_col, "")).strip() if recipient_name_col else ""

        cert = cert_by_row_id.get(row.id)
        if not recipient_name and cert:
            recipient_name = cert.recipient_name

        delivery = EmailDelivery(
            campaign_id=campaign.id,
            certificate_id=cert.id if cert else None,
            dataset_row_id=row.id,
            recipient_email=raw_email,
            recipient_name=recipient_name or None,
            subject=subject.strip(),
            status="pending",
            attempt_count=0,
        )
        session.add(delivery)

    await session.commit()
    await session.refresh(campaign)
    return campaign


async def execute_campaign_send(
    session: AsyncSession,
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    user_id: uuid.UUID,
) -> EmailCampaign:
    """Executes email delivery for all pending recipients in a campaign."""
    # 1. Project ownership check
    await verify_project_ownership(session, project_id, user_id)

    # 2. Get SMTP Provider Configuration
    stmt_prov = select(EmailProviderConfig).where(
        EmailProviderConfig.project_id == project_id,
        EmailProviderConfig.enabled.is_(True),
    )
    res_prov = await session.execute(stmt_prov)
    provider_config = res_prov.scalar_one_or_none()
    if not provider_config:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="SMTP email provider is not configured or is disabled for this project. Please configure SMTP in project settings.",
        )

    # 3. Get Campaign
    stmt_camp = select(EmailCampaign).where(
        EmailCampaign.id == campaign_id,
        EmailCampaign.project_id == project_id,
    )
    res_camp = await session.execute(stmt_camp)
    campaign = res_camp.scalar_one_or_none()
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Email campaign not found in this project.",
        )

    # Mark campaign as sending
    campaign.status = "sending"
    if not campaign.started_at:
        campaign.started_at = datetime.now(timezone.utc)
    await session.commit()
    await session.refresh(campaign)

    # 4. Fetch Deliveries to send (status = 'pending')
    stmt_del = (
        select(EmailDelivery)
        .where(
            EmailDelivery.campaign_id == campaign_id,
            EmailDelivery.status.in_(["pending"]),
        )
        .order_by(EmailDelivery.created_at.asc())
    )
    res_del = await session.execute(stmt_del)
    deliveries = list(res_del.scalars().all())

    # 5. Fetch associated Dataset & DatasetRows for template variable resolution
    stmt_ds = select(Dataset).where(Dataset.id == campaign.dataset_id)
    res_ds = await session.execute(stmt_ds)
    dataset = res_ds.scalar_one_or_none()
    column_mapping = dataset.column_mapping if dataset else {}

    # Query all dataset rows in memory
    stmt_all_rows = select(DatasetRow).where(DatasetRow.dataset_id == campaign.dataset_id)
    res_all_rows = await session.execute(stmt_all_rows)
    rows_by_id = {r.id: r for r in res_all_rows.scalars().all()}

    # Query all certificates in memory
    stmt_all_certs = select(Certificate).where(Certificate.project_id == project_id)
    res_all_certs = await session.execute(stmt_all_certs)
    certs_by_id = {c.id: c for c in res_all_certs.scalars().all()}

    # 6. Delivery Loop with Error Isolation
    for delivery in deliveries:
        # Check if campaign was cancelled mid-flight
        await session.refresh(campaign)
        if campaign.status == "cancelled":
            delivery.status = "skipped"
            delivery.error_message = "Campaign was cancelled before delivery."
            continue

        row = rows_by_id.get(delivery.dataset_row_id)
        cert = certs_by_id.get(delivery.certificate_id)

        # Build dynamic variables map
        row_data = row.row_data if row else {}
        variables = dict(row_data)

        # Map dynamic certificate fields
        for col_name, target_field in (column_mapping or {}).items():
            if col_name in row_data:
                variables[target_field] = row_data[col_name]

        if cert:
            variables["certificate_id"] = cert.certificate_id
            variables["recipient_name"] = cert.recipient_name
        elif "recipient_name" not in variables and delivery.recipient_name:
            variables["recipient_name"] = delivery.recipient_name

        rendered_subject = substitute_template_variables(campaign.subject, variables)
        rendered_body_html = substitute_template_variables(campaign.body_html, variables)
        rendered_body_text = substitute_template_variables(campaign.body_text or "", variables) if campaign.body_text else None

        attachment_path = cert.file_path if cert and cert.file_path and os.path.exists(cert.file_path) else None
        attachment_filename = f"{cert.certificate_id}.{cert.output_format}" if cert else None

        # Execute SMTP send
        delivery.last_attempt_at = datetime.now(timezone.utc)
        delivery.attempt_count += 1

        success, msg_id, err_code, err_msg = send_smtp_email(
            config=provider_config,
            recipient_email=delivery.recipient_email,
            subject=rendered_subject,
            body_html=rendered_body_html,
            body_text=rendered_body_text,
            recipient_name=delivery.recipient_name,
            attachment_path=attachment_path,
            attachment_filename=attachment_filename,
        )

        if success:
            delivery.status = "sent"
            delivery.sent_at = datetime.now(timezone.utc)
            delivery.provider_message_id = msg_id
            delivery.error_code = None
            delivery.error_message = None
        else:
            delivery.status = "failed"
            delivery.error_code = err_code
            delivery.error_message = err_msg

    await session.flush()

    # 7. Update Campaign Metrics
    stmt_counts = (
        select(
            EmailDelivery.status,
            func.count(EmailDelivery.id),
        )
        .where(EmailDelivery.campaign_id == campaign_id)
        .group_by(EmailDelivery.status)
    )
    res_counts = await session.execute(stmt_counts)
    counts_map = dict(res_counts.all())

    sent_count = counts_map.get("sent", 0)
    failed_count = counts_map.get("failed", 0)
    pending_count = counts_map.get("pending", 0)
    skipped_count = counts_map.get("skipped", 0)
    total_count = campaign.total_count or (sent_count + failed_count + pending_count + skipped_count)

    campaign.sent_count = sent_count
    campaign.failed_count = failed_count
    campaign.pending_count = pending_count
    campaign.skipped_count = skipped_count
    campaign.progress = 100.0 if total_count == 0 else round(((sent_count + failed_count + skipped_count) / total_count) * 100.0, 1)

    if campaign.status != "cancelled":
        if pending_count == 0:
            campaign.completed_at = datetime.now(timezone.utc)
            if failed_count == 0:
                campaign.status = "completed"
            elif sent_count > 0:
                campaign.status = "completed_with_errors"
            else:
                campaign.status = "failed"

    await session.commit()
    await session.refresh(campaign)
    return campaign


async def retry_failed_deliveries(
    session: AsyncSession,
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    user_id: uuid.UUID,
) -> EmailCampaign:
    """Resets failed deliveries back to pending and re-executes delivery."""
    await verify_project_ownership(session, project_id, user_id)

    stmt_failed = (
        select(EmailDelivery)
        .where(
            EmailDelivery.campaign_id == campaign_id,
            EmailDelivery.status == "failed",
            EmailDelivery.attempt_count < MAX_RETRIES,
        )
    )
    res_failed = await session.execute(stmt_failed)
    failed_deliveries = list(res_failed.scalars().all())

    if not failed_deliveries:
        stmt_camp = select(EmailCampaign).where(EmailCampaign.id == campaign_id)
        res_camp = await session.execute(stmt_camp)
        return res_camp.scalar_one()

    for d in failed_deliveries:
        d.status = "pending"

    stmt_camp = select(EmailCampaign).where(EmailCampaign.id == campaign_id)
    res_camp = await session.execute(stmt_camp)
    campaign = res_camp.scalar_one()
    campaign.status = "draft"
    await session.commit()

    return await execute_campaign_send(session, project_id, campaign_id, user_id)



async def cancel_email_campaign(
    session: AsyncSession,
    project_id: uuid.UUID,
    campaign_id: uuid.UUID,
    user_id: uuid.UUID,
) -> EmailCampaign:
    """Cancels a campaign draft, queued, or sending job and marks pending deliveries as skipped."""
    await verify_project_ownership(session, project_id, user_id)

    stmt_camp = select(EmailCampaign).where(
        EmailCampaign.id == campaign_id,
        EmailCampaign.project_id == project_id,
    )
    res_camp = await session.execute(stmt_camp)
    campaign = res_camp.scalar_one_or_none()
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found in this project.",
        )

    campaign.status = "cancelled"
    campaign.completed_at = datetime.now(timezone.utc)

    # Mark remaining pending deliveries as skipped
    stmt_del = select(EmailDelivery).where(
        EmailDelivery.campaign_id == campaign_id,
        EmailDelivery.status == "pending",
    )
    res_del = await session.execute(stmt_del)
    for d in res_del.scalars().all():
        d.status = "skipped"
        d.error_message = "Campaign was cancelled."

    await session.commit()
    await session.refresh(campaign)
    return campaign
