"""Report generation service for CSV exports."""
import csv
import io
from datetime import datetime, timezone
from typing import AsyncGenerator, Optional
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.certificate import Certificate
from app.models.certificate_verification_log import CertificateVerificationLog
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow
from app.models.email_campaign import EmailCampaign
from app.models.email_delivery import EmailDelivery
from app.models.project import Project


def _sanitize_csv_cell(value: Optional[str]) -> str:
    """Sanitize cell value against CSV formula injection."""
    if value is None:
        return ""
    val_str = str(value).strip()
    if val_str.startswith(("=", "+", "-", "@", "\t", "\r")):
        return f"'{val_str}"
    return val_str


async def generate_certificate_report_csv(
    session: AsyncSession,
    project_id: UUID,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    max_rows: int = 10000,
) -> str:
    """Generate CSV report for project certificates."""
    stmt = (
        select(Certificate)
        .where(Certificate.project_id == project_id)
        .order_by(Certificate.created_at.desc())
    )
    if start_date:
        if start_date.tzinfo is None:
            start_date = start_date.replace(tzinfo=timezone.utc)
        stmt = stmt.where(Certificate.created_at >= start_date)
    if end_date:
        if end_date.tzinfo is None:
            end_date = end_date.replace(tzinfo=timezone.utc)
        stmt = stmt.where(Certificate.created_at <= end_date)

    stmt = stmt.limit(max_rows)
    res = await session.execute(stmt)
    certificates = res.scalars().all()

    # Pre-fetch dataset rows for course resolution if needed
    row_ids = [c.dataset_row_id for c in certificates if c.dataset_row_id]
    course_map = {}
    if row_ids:
        stmt_rows = select(DatasetRow).where(DatasetRow.id.in_(row_ids))
        res_rows = await session.execute(stmt_rows)
        for r in res_rows.scalars().all():
            if r.row_data:
                for k, v in r.row_data.items():
                    if k.lower() in ("course", "course_name", "event", "program"):
                        course_map[r.id] = str(v)
                        break

    output = io.StringIO()
    writer = csv.writer(output)

    # Headers
    writer.writerow([
        "Certificate ID",
        "Recipient Name",
        "Course Name",
        "Output Format",
        "Status",
        "Verification Status",
        "Verification Code",
        "Verification Enabled",
        "Issue Date",
        "Revocation Reason",
        "Revoked At",
    ])

    for cert in certificates:
        course = course_map.get(cert.dataset_row_id, "")
        issue_date_str = cert.issued_at.strftime("%Y-%m-%d %H:%M:%S UTC") if cert.issued_at else ""
        revoked_at_str = cert.revoked_at.strftime("%Y-%m-%d %H:%M:%S UTC") if cert.revoked_at else ""
        
        writer.writerow([
            _sanitize_csv_cell(cert.certificate_id),
            _sanitize_csv_cell(cert.recipient_name),
            _sanitize_csv_cell(course),
            _sanitize_csv_cell(cert.output_format.upper() if cert.output_format else "PNG"),
            _sanitize_csv_cell(cert.status),
            _sanitize_csv_cell(cert.verification_status),
            _sanitize_csv_cell(cert.verification_code),
            "Yes" if cert.verification_enabled else "No",
            _sanitize_csv_cell(issue_date_str),
            _sanitize_csv_cell(cert.revocation_reason or ""),
            _sanitize_csv_cell(revoked_at_str),
        ])

    return output.getvalue()


async def generate_email_delivery_report_csv(
    session: AsyncSession,
    project_id: UUID,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    max_rows: int = 10000,
) -> str:
    """Generate CSV report for project email deliveries."""
    stmt = (
        select(EmailDelivery, EmailCampaign.name.label("campaign_name"))
        .join(EmailCampaign, EmailDelivery.campaign_id == EmailCampaign.id)
        .where(EmailCampaign.project_id == project_id)
        .order_by(EmailDelivery.created_at.desc())
    )
    if start_date:
        if start_date.tzinfo is None:
            start_date = start_date.replace(tzinfo=timezone.utc)
        stmt = stmt.where(EmailDelivery.created_at >= start_date)
    if end_date:
        if end_date.tzinfo is None:
            end_date = end_date.replace(tzinfo=timezone.utc)
        stmt = stmt.where(EmailDelivery.created_at <= end_date)

    stmt = stmt.limit(max_rows)
    res = await session.execute(stmt)
    records = res.fetchall()

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Campaign Name",
        "Recipient Name",
        "Recipient Email",
        "Certificate ID",
        "Delivery Status",
        "Attempt Count",
        "Sent At",
        "Error Code",
        "Error Message",
    ])

    for delivery, camp_name in records:
        sent_at_str = delivery.sent_at.strftime("%Y-%m-%d %H:%M:%S UTC") if delivery.sent_at else ""
        writer.writerow([
            _sanitize_csv_cell(camp_name),
            _sanitize_csv_cell(delivery.recipient_name),
            _sanitize_csv_cell(delivery.recipient_email),
            _sanitize_csv_cell(str(delivery.certificate_id) if delivery.certificate_id else ""),
            _sanitize_csv_cell(delivery.status),
            str(delivery.attempt_count),
            _sanitize_csv_cell(sent_at_str),
            _sanitize_csv_cell(delivery.error_code or ""),
            _sanitize_csv_cell(delivery.error_message or ""),
        ])

    return output.getvalue()


async def generate_verification_report_csv(
    session: AsyncSession,
    project_id: UUID,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    max_rows: int = 10000,
) -> str:
    """Generate CSV report for certificate verification audit attempts."""
    stmt = (
        select(CertificateVerificationLog, Certificate.certificate_id.label("cert_custom_id"), Certificate.recipient_name.label("recipient"))
        .outerjoin(Certificate, CertificateVerificationLog.certificate_id == Certificate.id)
        .where(CertificateVerificationLog.project_id == project_id)
        .order_by(CertificateVerificationLog.created_at.desc())
    )
    if start_date:
        if start_date.tzinfo is None:
            start_date = start_date.replace(tzinfo=timezone.utc)
        stmt = stmt.where(CertificateVerificationLog.created_at >= start_date)
    if end_date:
        if end_date.tzinfo is None:
            end_date = end_date.replace(tzinfo=timezone.utc)
        stmt = stmt.where(CertificateVerificationLog.created_at <= end_date)

    stmt = stmt.limit(max_rows)
    res = await session.execute(stmt)
    records = res.fetchall()

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Certificate ID",
        "Recipient Name",
        "Verification Code Entered",
        "Verification Result",
        "Verification Method",
        "Timestamp",
        "User Agent",
    ])

    for log_obj, cert_code, recipient in records:
        ts_str = log_obj.created_at.strftime("%Y-%m-%d %H:%M:%S UTC") if log_obj.created_at else ""
        writer.writerow([
            _sanitize_csv_cell(cert_code or "N/A"),
            _sanitize_csv_cell(recipient or "N/A"),
            _sanitize_csv_cell(log_obj.verification_code_entered),
            _sanitize_csv_cell(log_obj.verification_result),
            _sanitize_csv_cell(log_obj.verification_method.upper()),
            _sanitize_csv_cell(ts_str),
            _sanitize_csv_cell(log_obj.user_agent or "Unknown"),
        ])

    return output.getvalue()
