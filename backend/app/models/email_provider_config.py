"""EmailProviderConfig SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, String, Integer, Boolean, Text, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class EmailProviderConfig(Base):
    __tablename__ = "email_provider_configs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    provider_type = Column(String(50), default="smtp", nullable=False)
    host = Column(String(255), nullable=False)
    port = Column(Integer, default=587, nullable=False)
    username = Column(String(255), nullable=False)
    encrypted_password = Column(Text, nullable=True)
    use_tls = Column(Boolean, default=True, nullable=False)
    from_email = Column(String(320), nullable=False)
    from_name = Column(String(255), nullable=True)
    reply_to = Column(String(320), nullable=True)
    enabled = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    project = relationship("Project", back_populates="email_provider_config")
