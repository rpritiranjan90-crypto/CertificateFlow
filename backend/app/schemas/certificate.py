"""Certificate & GenerationJob Pydantic Schemas."""
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, field_validator, ConfigDict


class GenerationRequest(BaseModel):
    template_id: uuid.UUID = Field(..., description="ID of the template to render")
    dataset_id: uuid.UUID = Field(..., description="ID of the validated dataset")
    output_format: str = Field("pdf", description="Target file format: 'pdf' or 'png'")

    @field_validator("output_format")
    @classmethod
    def validate_output_format(cls, v: str) -> str:
        cleaned = v.strip().lower().lstrip(".")
        if cleaned not in {"pdf", "png"}:
            raise ValueError("Output format must be 'pdf' or 'png'")
        return cleaned


class GenerationJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    template_id: uuid.UUID
    dataset_id: uuid.UUID
    output_format: str
    status: str
    total_count: int
    success_count: int
    failed_count: int
    progress: float
    error_summary: Optional[Dict[str, Any]] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


class CertificateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    template_id: uuid.UUID
    dataset_id: uuid.UUID
    dataset_row_id: Optional[uuid.UUID] = None
    generation_job_id: Optional[uuid.UUID] = None
    certificate_id: str
    recipient_name: str
    output_format: str
    status: str
    error_message: Optional[str] = None
    verification_code: Optional[str] = None
    verification_status: Optional[str] = "valid"
    revoked_at: Optional[datetime] = None
    revocation_reason: Optional[str] = None
    verification_enabled: Optional[bool] = True
    created_at: datetime
    updated_at: datetime


class CertificateListResponse(BaseModel):
    certificates: List[CertificateResponse]
    total: int
    page: int
    page_size: int
