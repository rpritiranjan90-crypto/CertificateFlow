"""GenerationJob SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, func, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class GenerationJob(Base):
    __tablename__ = "generation_jobs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    template_id = Column(
        UUID(as_uuid=True),
        ForeignKey("templates.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    dataset_id = Column(
        UUID(as_uuid=True),
        ForeignKey("datasets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    output_format = Column(String(10), default="pdf", nullable=False)  # pdf or png
    status = Column(String(30), default="queued", nullable=False, index=True)  # queued, running, completed, completed_with_errors, failed
    total_count = Column(Integer, default=0, nullable=False)
    success_count = Column(Integer, default=0, nullable=False)
    failed_count = Column(Integer, default=0, nullable=False)
    progress = Column(Float, default=0.0, nullable=False)
    error_summary = Column(JSON, nullable=True, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    project = relationship("Project", back_populates="generation_jobs")
    template = relationship("Template", back_populates="generation_jobs")
    dataset = relationship("Dataset", back_populates="generation_jobs")
    certificates = relationship(
        "Certificate",
        back_populates="generation_job",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
