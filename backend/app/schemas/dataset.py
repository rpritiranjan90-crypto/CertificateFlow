"""Dataset Pydantic Schemas."""
import uuid
from typing import List, Dict, Any, Optional
from datetime import datetime
from pydantic import BaseModel, Field


class DatasetResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    template_id: Optional[uuid.UUID] = None
    name: str
    original_filename: str
    file_type: str
    row_count: int
    column_count: int
    headers: List[str] = Field(default_factory=list)
    status: str
    validation_summary: Optional[Dict[str, Any]] = None
    column_mapping: Optional[Dict[str, str]] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_model(cls, dataset: Any) -> "DatasetResponse":
        return cls(
            id=dataset.id,
            project_id=dataset.project_id,
            template_id=dataset.template_id,
            name=dataset.name,
            original_filename=dataset.original_filename,
            file_type=dataset.file_type,
            row_count=dataset.row_count,
            column_count=dataset.column_count,
            headers=dataset.headers or [],
            status=dataset.status,
            validation_summary=dataset.validation_summary,
            column_mapping=dataset.column_mapping,
            created_at=dataset.created_at,
            updated_at=dataset.updated_at,
        )


class DatasetListResponse(BaseModel):
    datasets: List[DatasetResponse]
    total: int


class DatasetPreviewRow(BaseModel):
    row_number: int
    row_data: Dict[str, Any]
    validation_status: str
    validation_errors: Optional[List[Dict[str, Any]]] = None


class DatasetPreviewResponse(BaseModel):
    dataset_id: uuid.UUID
    headers: List[str]
    rows: List[DatasetPreviewRow]
    total_rows: int
    column_count: int
    limit: int
    offset: int


class ColumnMappingUpdate(BaseModel):
    template_id: Optional[uuid.UUID] = None
    column_mapping: Dict[str, str] = Field(..., description="Mapping of spreadsheet column names to certificate fields")


class DatasetValidationError(BaseModel):
    row: int
    column: str
    code: str
    message: str


class ValidationSummary(BaseModel):
    total_rows: int
    valid_rows: int
    error_rows: int
    errors_by_column: Dict[str, int] = Field(default_factory=dict)
    errors: List[DatasetValidationError] = Field(default_factory=list)


class DatasetValidationResponse(BaseModel):
    dataset_id: uuid.UUID
    status: str
    validation_summary: ValidationSummary
