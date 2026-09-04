"""Dataset SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, func, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    template_id = Column(
        UUID(as_uuid=True),
        ForeignKey("templates.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    name = Column(String(200), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_type = Column(String(20), nullable=False)  # csv or xlsx
    file_path = Column(String(500), nullable=False)
    row_count = Column(Integer, default=0, nullable=False)
    column_count = Column(Integer, default=0, nullable=False)
    headers = Column(JSON, nullable=True, default=list)
    status = Column(String(50), default="uploaded", nullable=False)  # uploaded, mapped, validated, error
    validation_summary = Column(JSON, nullable=True, default=dict)
    column_mapping = Column(JSON, nullable=True, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    project = relationship("Project", back_populates="datasets")
    template = relationship("Template", back_populates="datasets")
    rows = relationship(
        "DatasetRow",
        back_populates="dataset",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="DatasetRow.row_number",
        lazy="selectin",
    )
    certificates = relationship(
        "Certificate",
        back_populates="dataset",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    generation_jobs = relationship(
        "GenerationJob",
        back_populates="dataset",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    email_campaigns = relationship(
        "EmailCampaign",
        back_populates="dataset",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

