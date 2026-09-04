"""DatasetRow SQLAlchemy Database Model."""
import uuid
from sqlalchemy import Column, Integer, DateTime, ForeignKey, func, JSON, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class DatasetRow(Base):
    __tablename__ = "dataset_rows"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_id = Column(
        UUID(as_uuid=True),
        ForeignKey("datasets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    row_number = Column(Integer, nullable=False, index=True)
    row_data = Column(JSON, nullable=False, default=dict)
    validation_status = Column(String(20), default="pending", nullable=False)  # valid, invalid, pending
    validation_errors = Column(JSON, nullable=True, default=list)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    dataset = relationship("Dataset", back_populates="rows")
    certificates = relationship("Certificate", back_populates="dataset_row")
    email_deliveries = relationship("EmailDelivery", back_populates="dataset_row")

