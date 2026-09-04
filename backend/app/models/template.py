"""Template SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, func, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class Template(Base):
    __tablename__ = "templates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name = Column(String(200), nullable=False)
    background_image_path = Column(String(500), nullable=True)
    background_width = Column(Integer, nullable=True)
    background_height = Column(Integer, nullable=True)
    canvas_config = Column(JSON, nullable=True, default=dict)
    status = Column(String(50), default="draft", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    project = relationship("Project", back_populates="templates")
    fields = relationship(
        "TemplateField",
        back_populates="template",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="TemplateField.z_index",
        lazy="selectin",
    )
    datasets = relationship(
        "Dataset",
        back_populates="template",
        lazy="selectin",
    )
    certificates = relationship(
        "Certificate",
        back_populates="template",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    generation_jobs = relationship(
        "GenerationJob",
        back_populates="template",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    email_campaigns = relationship(
        "EmailCampaign",
        back_populates="template",
    )

