"""SMTP Transport & MIME Email Generation Engine."""
import os
import re
import smtplib
import ssl
import uuid
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from email.utils import formataddr, make_msgid
from typing import Optional, Tuple

from app.models.email_provider_config import EmailProviderConfig
from app.services.email_crypto import decrypt_secret
from app.services.certificate_storage import is_safe_certificate_path
from app.core.logging import logger

MAX_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB
SMTP_TIMEOUT_SECONDS = 15


def sanitize_header_value(value: Optional[str]) -> str:
    """Removes CRLF line breaks to prevent SMTP header injection attacks."""
    if not value:
        return ""
    return re.sub(r"[\r\n]+", " ", str(value)).strip()


def validate_email_address_format(email: str) -> bool:
    """Checks if email format is standard and valid without CRLF."""
    if not email or "\r" in email or "\n" in email:
        return False
    email_regex = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
    return bool(re.match(email_regex, email.strip()))


def create_smtp_connection(config: EmailProviderConfig) -> smtplib.SMTP:
    """Establishes authenticated SMTP connection based on configuration."""
    host = config.host.strip()
    port = int(config.port)
    password = decrypt_secret(config.encrypted_password) if config.encrypted_password else ""

    context = ssl.create_default_context()

    if port == 465:
        # Implicit SSL
        server = smtplib.SMTP_SSL(host, port, context=context, timeout=SMTP_TIMEOUT_SECONDS)
    else:
        # Standard SMTP / STARTTLS (ports 587, 25, 2525, etc.)
        server = smtplib.SMTP(host, port, timeout=SMTP_TIMEOUT_SECONDS)
        server.ehlo()
        if config.use_tls:
            server.starttls(context=context)
            server.ehlo()

    if config.username and password:
        server.login(config.username.strip(), password)

    return server


def send_smtp_email(
    config: EmailProviderConfig,
    recipient_email: str,
    subject: str,
    body_html: str,
    body_text: Optional[str] = None,
    recipient_name: Optional[str] = None,
    attachment_path: Optional[str] = None,
    attachment_filename: Optional[str] = None,
) -> Tuple[bool, Optional[str], Optional[str], Optional[str]]:
    """Sends a single email with HTML body and optional certificate attachment via SMTP.
    
    Returns:
        Tuple[success: bool, provider_message_id: Optional[str], error_code: Optional[str], error_message: Optional[str]]
    """
    # 1. Header & Address Sanitization
    recipient_clean = sanitize_header_value(recipient_email)
    if not validate_email_address_format(recipient_clean):
        return False, None, "INVALID_RECIPIENT", f"Invalid recipient email format: '{recipient_email}'"

    clean_subject = sanitize_header_value(subject)
    clean_from_email = sanitize_header_value(config.from_email)
    clean_from_name = sanitize_header_value(config.from_name)
    clean_reply_to = sanitize_header_value(config.reply_to)
    clean_recipient_name = sanitize_header_value(recipient_name)

    # 2. Build MIME message
    msg = MIMEMultipart("mixed")
    msg["Subject"] = clean_subject
    msg["From"] = formataddr((clean_from_name, clean_from_email)) if clean_from_name else clean_from_email
    msg["To"] = formataddr((clean_recipient_name, recipient_clean)) if clean_recipient_name else recipient_clean
    if clean_reply_to:
        msg["Reply-To"] = clean_reply_to

    msg_id = make_msgid()
    msg["Message-ID"] = msg_id

    # 3. Alternative container for Text + HTML
    msg_body = MIMEMultipart("alternative")
    if body_text:
        msg_body.attach(MIMEText(body_text, "plain", "utf-8"))
    msg_body.attach(MIMEText(body_html, "html", "utf-8"))
    msg.attach(msg_body)

    # 4. Process Certificate Attachment
    if attachment_path:
        if not is_safe_certificate_path(attachment_path) or not os.path.exists(attachment_path):
            return False, None, "ATTACHMENT_NOT_FOUND", f"Certificate file '{attachment_path}' does not exist or is invalid."

        file_size = os.path.getsize(attachment_path)
        if file_size > MAX_ATTACHMENT_SIZE_BYTES:
            return False, None, "ATTACHMENT_TOO_LARGE", f"Attachment file size ({file_size} bytes) exceeds maximum limit."

        try:
            with open(attachment_path, "rb") as f:
                attach_data = f.read()

            out_filename = attachment_filename or os.path.basename(attachment_path)
            out_filename = sanitize_header_value(out_filename)

            part = MIMEApplication(attach_data, Name=out_filename)
            part["Content-Disposition"] = f'attachment; filename="{out_filename}"'
            msg.attach(part)
        except Exception as exc:
            return False, None, "ATTACHMENT_READ_ERROR", f"Failed to attach certificate file: {str(exc)}"

    # 5. Connect and Send via SMTP
    try:
        with create_smtp_connection(config) as server:
            server.send_message(msg)
        return True, msg_id, None, None

    except smtplib.SMTPAuthenticationError as exc:
        logger.warning(f"SMTP authentication failed: {str(exc)}")
        return False, None, "SMTP_AUTH_FAILED", "SMTP authentication failed. Please verify username and password."
    except smtplib.SMTPConnectError as exc:
        logger.warning(f"SMTP connection error: {str(exc)}")
        return False, None, "SMTP_CONNECTION_FAILED", f"Could not connect to SMTP server '{config.host}:{config.port}'."
    except smtplib.SMTPServerDisconnected as exc:
        logger.warning(f"SMTP server disconnected: {str(exc)}")
        return False, None, "SMTP_CONNECTION_FAILED", "SMTP server disconnected unexpectedly."
    except smtplib.SMTPRecipientsRefused as exc:
        logger.warning(f"SMTP recipient refused: {str(exc)}")
        return False, None, "INVALID_RECIPIENT", f"Recipient email was refused by SMTP server: {str(exc)}"
    except TimeoutError as exc:
        logger.warning(f"SMTP timeout: {str(exc)}")
        return False, None, "SMTP_TIMEOUT", "SMTP connection timed out."
    except Exception as exc:
        logger.error(f"Unexpected SMTP error while sending email: {str(exc)}")
        return False, None, "SMTP_ERROR", str(exc)


def test_smtp_connection(config: EmailProviderConfig, test_recipient: str) -> Tuple[bool, Optional[str]]:
    """Sends a lightweight verification email to test SMTP credentials."""
    test_subject = "CertificateFlow — SMTP Connection Test"
    test_body_html = """
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b;">
        <h2>CertificateFlow SMTP Configuration Verified</h2>
        <p>This is a test email confirming that your SMTP settings in CertificateFlow are working properly.</p>
        <p style="color: #64748b; font-size: 13px;">Sent from CertificateFlow Platform</p>
    </div>
    """
    test_body_text = "CertificateFlow SMTP Configuration Verified. This is a test email confirming your SMTP settings."

    success, _, error_code, error_msg = send_smtp_email(
        config=config,
        recipient_email=test_recipient,
        subject=test_subject,
        body_html=test_body_html,
        body_text=test_body_text,
    )
    if not success:
        return False, f"[{error_code}] {error_msg}"
    return True, None
