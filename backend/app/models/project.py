"""Project SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(50), default="draft", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    user = relationship("User", back_populates="projects")
    templates = relationship(
        "Template",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    datasets = relationship(
        "Dataset",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    certificates = relationship(
        "Certificate",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    generation_jobs = relationship(
        "GenerationJob",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    email_campaigns = relationship(
        "EmailCampaign",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    email_provider_config = relationship(
        "EmailProviderConfig",
        back_populates="project",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    verification_logs = relationship(
        "CertificateVerificationLog",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    activity_logs = relationship(
        "ActivityLog",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


