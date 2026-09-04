"""Certificate SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class Certificate(Base):
    __tablename__ = "certificates"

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
    dataset_row_id = Column(
        UUID(as_uuid=True),
        ForeignKey("dataset_rows.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    generation_job_id = Column(
        UUID(as_uuid=True),
        ForeignKey("generation_jobs.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    certificate_id = Column(String(100), nullable=False, index=True)
    recipient_name = Column(String(500), nullable=False, index=True)
    output_format = Column(String(10), default="pdf", nullable=False)  # pdf or png
    file_path = Column(String(500), nullable=False)
    status = Column(String(30), default="pending", nullable=False, index=True)  # pending, generating, generated, failed
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    project = relationship("Project", back_populates="certificates")
    template = relationship("Template", back_populates="certificates")
    dataset = relationship("Dataset", back_populates="certificates")
    dataset_row = relationship("DatasetRow", back_populates="certificates")
    generation_job = relationship("GenerationJob", back_populates="certificates")
    email_deliveries = relationship("EmailDelivery", back_populates="certificate")

