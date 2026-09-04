"""EmailDelivery SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, String, Integer, Text, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class EmailDelivery(Base):
    __tablename__ = "email_deliveries"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(
        UUID(as_uuid=True),
        ForeignKey("email_campaigns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    certificate_id = Column(
        UUID(as_uuid=True),
        ForeignKey("certificates.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    dataset_row_id = Column(
        UUID(as_uuid=True),
        ForeignKey("dataset_rows.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    recipient_email = Column(String(320), nullable=False, index=True)
    recipient_name = Column(String(500), nullable=True)
    subject = Column(String(500), nullable=False)
    status = Column(String(30), default="pending", nullable=False, index=True)
    # pending, sending, sent, failed, skipped

    attempt_count = Column(Integer, default=0, nullable=False)
    provider_message_id = Column(String(500), nullable=True)
    error_code = Column(String(100), nullable=True)
    error_message = Column(Text, nullable=True)

    sent_at = Column(DateTime(timezone=True), nullable=True)
    last_attempt_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    campaign = relationship("EmailCampaign", back_populates="deliveries")
    certificate = relationship("Certificate", back_populates="email_deliveries")
    dataset_row = relationship("DatasetRow", back_populates="email_deliveries")
