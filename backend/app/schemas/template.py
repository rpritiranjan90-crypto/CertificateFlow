"""Template Pydantic Schemas."""
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, field_validator, ConfigDict


class TypographyConfig(BaseModel):
    font_family: str = Field("Inter", description="Google Font family")
    font_size: float = Field(32.0, ge=8.0, le=200.0, description="Font size in px")
    font_weight: str = Field("normal", description="normal, bold, 500, 600, 700")
    font_style: str = Field("normal", description="normal or italic")
    color: str = Field("#0F172A", description="Hex or rgba color string")
    alignment: str = Field("center", description="left, center, right")
    rotation: float = Field(0.0, description="Rotation angle in degrees")


class TemplateFieldSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[uuid.UUID] = None
    field_key: str = Field(..., max_length=100, description="Identifier (e.g. recipient_name)")
    field_type: str = Field("text", max_length=50)
    label: Optional[str] = Field(None, max_length=150)
    x: float = Field(0.0, description="X coordinate on canvas")
    y: float = Field(0.0, description="Y coordinate on canvas")
    width: Optional[float] = None
    height: Optional[float] = None
    typography: Dict[str, Any] = Field(default_factory=dict)
    default_text: Optional[str] = Field(None, max_length=500)
    z_index: int = Field(0)


class TemplateCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200, description="Template title")

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Template name cannot be empty")
        return cleaned


class TemplateUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    canvas_config: Optional[Dict[str, Any]] = None
    status: Optional[str] = None
    fields: Optional[List[TemplateFieldSchema]] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            cleaned = v.strip()
            if not cleaned:
                raise ValueError("Template name cannot be empty")
            return cleaned
        return v


class TemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    name: str
    has_background: bool = False
    background_width: Optional[int] = None
    background_height: Optional[int] = None
    canvas_config: Optional[Dict[str, Any]] = None
    status: str
    fields: List[TemplateFieldSchema] = []
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_orm_model(cls, template: Any) -> "TemplateResponse":
        return cls(
            id=template.id,
            project_id=template.project_id,
            name=template.name,
            has_background=bool(template.background_image_path),
            background_width=template.background_width,
            background_height=template.background_height,
            canvas_config=template.canvas_config or {},
            status=template.status,
            fields=[
                TemplateFieldSchema.model_validate(f)
                for f in getattr(template, "fields", [])
            ],
            created_at=template.created_at,
            updated_at=template.updated_at,
        )


class TemplateListResponse(BaseModel):
    templates: List[TemplateResponse]
    total: int


class BackgroundUploadResponse(BaseModel):
    template_id: uuid.UUID
    background_width: int
    background_height: int
    has_background: bool = True
    message: str = "Background image uploaded and verified successfully"
