"""CertificateVerificationLog SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class CertificateVerificationLog(Base):
    __tablename__ = "certificate_verification_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    certificate_id = Column(
        UUID(as_uuid=True),
        ForeignKey("certificates.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    verification_code_entered = Column(String(100), nullable=True, index=True)
    verification_result = Column(String(30), nullable=False, index=True)  # valid, revoked, not_found, invalid
    verification_method = Column(String(30), default="qr", nullable=False)  # qr, code, api
    user_agent = Column(String(300), nullable=True)
    verified_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    certificate = relationship("Certificate", back_populates="verification_logs")
    project = relationship("Project", back_populates="verification_logs")
