"""Email Campaign & Provider Configuration Pydantic Schemas."""
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, EmailStr, ConfigDict, field_validator


class EmailProviderConfigRequest(BaseModel):
    provider_type: str = Field("smtp", description="Provider type: smtp, gmail, sendgrid, custom")
    host: str = Field(..., min_length=1, max_length=255, description="SMTP server hostname")
    port: int = Field(587, ge=1, le=65535, description="SMTP server port (e.g. 587, 465, 25)")
    username: str = Field(..., min_length=1, max_length=255, description="SMTP account username")
    password: Optional[str] = Field(None, description="SMTP account password (leave blank to keep unchanged)")
    use_tls: bool = Field(True, description="Whether to use TLS/STARTTLS")
    from_email: str = Field(..., min_length=3, max_length=320, description="Sender from email address")
    from_name: Optional[str] = Field(None, max_length=255, description="Sender display name")
    reply_to: Optional[str] = Field(None, max_length=320, description="Reply-to email address")
    enabled: bool = Field(True, description="Whether this email provider is active")

    @field_validator("host", "username", "from_email")
    @classmethod
    def strip_and_validate_no_newlines(cls, v: str) -> str:
        cleaned = v.strip()
        if "\r" in cleaned or "\n" in cleaned:
            raise ValueError("Newlines or control characters are not permitted in email configuration.")
        return cleaned


class EmailProviderConfigResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    provider_type: str
    host: str
    port: int
    username: str
    use_tls: bool
    from_email: str
    from_name: Optional[str] = None
    reply_to: Optional[str] = None
    enabled: bool
    is_configured: bool = True
    created_at: datetime
    updated_at: datetime


class EmailProviderTestRequest(BaseModel):
    test_recipient: str = Field(..., min_length=3, max_length=320, description="Destination email address for test message")

    @field_validator("test_recipient")
    @classmethod
    def validate_test_email(cls, v: str) -> str:
        cleaned = v.strip()
        if "\r" in cleaned or "\n" in cleaned or "@" not in cleaned:
            raise ValueError("Invalid test recipient email address.")
        return cleaned


class EmailProviderTestResponse(BaseModel):
    success: bool
    message: str


class CreateEmailCampaignRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200, description="Name of the email campaign")
    dataset_id: uuid.UUID = Field(..., description="ID of the validated dataset")
    template_id: Optional[uuid.UUID] = Field(None, description="Optional ID of the template for certificate attachment matching")
    recipient_email_column: str = Field(..., min_length=1, max_length=200, description="Header name in dataset containing recipient emails")
    subject: str = Field(..., min_length=1, max_length=500, description="Email subject line with optional {{variables}}")
    body_html: str = Field(..., min_length=1, description="Email HTML body content with optional {{variables}}")
    body_text: Optional[str] = Field(None, description="Plain text fallback body")

    @field_validator("subject")
    @classmethod
    def validate_subject_no_newlines(cls, v: str) -> str:
        cleaned = v.strip()
        if "\r" in cleaned or "\n" in cleaned:
            raise ValueError("Subject line cannot contain newline characters.")
        return cleaned


class EmailPreviewRequest(BaseModel):
    dataset_id: uuid.UUID
    template_id: Optional[uuid.UUID] = None
    recipient_email_column: str
    subject: str
    body_html: str
    body_text: Optional[str] = None
    row_index: int = Field(0, ge=0, description="0-indexed row number from valid rows to preview")


class EmailPreviewResponse(BaseModel):
    recipient_email: str
    recipient_name: Optional[str] = None
    subject: str
    body_html: str
    body_text: Optional[str] = None
    attachment_filename: Optional[str] = None
    sample_variables: Dict[str, Any] = Field(default_factory=dict)


class EmailDeliveryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    campaign_id: uuid.UUID
    certificate_id: Optional[uuid.UUID] = None
    dataset_row_id: Optional[uuid.UUID] = None
    recipient_email: str
    recipient_name: Optional[str] = None
    subject: str
    status: str
    attempt_count: int
    provider_message_id: Optional[str] = None
    error_code: Optional[str] = None
    error_message: Optional[str] = None
    sent_at: Optional[datetime] = None
    last_attempt_at: Optional[datetime] = None
    created_at: datetime


class EmailDeliveryListResponse(BaseModel):
    deliveries: List[EmailDeliveryResponse]
    total: int
    page: int
    page_size: int


class EmailCampaignResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    dataset_id: uuid.UUID
    template_id: Optional[uuid.UUID] = None
    name: str
    subject: str
    body_html: str
    body_text: Optional[str] = None
    recipient_email_column: str
    status: str
    total_count: int
    pending_count: int
    sent_count: int
    failed_count: int
    skipped_count: int
    progress: float
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class EmailCampaignListResponse(BaseModel):
    campaigns: List[EmailCampaignResponse]
    total: int
    page: int
    page_size: int


class EmailColumnSuggestionResponse(BaseModel):
    suggested_column: Optional[str] = None
    all_headers: List[str] = Field(default_factory=list)
