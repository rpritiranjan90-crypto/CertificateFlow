"""create_certificate_verification_and_logs

Revision ID: b71239c4e81a
Revises: 0fa934718b9e
Create Date: 2026-09-04 18:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b71239c4e81a'
down_revision: Union[str, Sequence[str], None] = '0fa934718b9e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # 1. Add verification columns to certificates
    op.add_column('certificates', sa.Column('verification_code', sa.String(length=64), nullable=True))
    op.add_column('certificates', sa.Column('verification_token_hash', sa.String(length=128), nullable=True))
    op.add_column('certificates', sa.Column('verification_status', sa.String(length=30), server_default='valid', nullable=False))
    op.add_column('certificates', sa.Column('issued_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False))
    op.add_column('certificates', sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('certificates', sa.Column('revocation_reason', sa.Text(), nullable=True))
    op.add_column('certificates', sa.Column('verification_enabled', sa.Boolean(), server_default=sa.text('true'), nullable=False))

    # Populate verification_code and verification_token_hash for any existing certificates
    op.execute(
        "UPDATE certificates SET "
        "verification_code = 'CF-' || UPPER(SUBSTRING(MD5(RANDOM()::text || id::text) FROM 1 FOR 12)), "
        "verification_token_hash = MD5(RANDOM()::text) "
        "WHERE verification_code IS NULL"
    )

    # Set nullable=False after populating
    op.alter_column('certificates', 'verification_code', nullable=False)
    op.alter_column('certificates', 'verification_token_hash', nullable=False)

    # Create indexes on certificates verification columns
    op.create_index(op.f('ix_certificates_verification_code'), 'certificates', ['verification_code'], unique=True)
    op.create_index(op.f('ix_certificates_verification_token_hash'), 'certificates', ['verification_token_hash'], unique=False)
    op.create_index(op.f('ix_certificates_verification_status'), 'certificates', ['verification_status'], unique=False)

    # 2. Create certificate_verification_logs table
    op.create_table(
        'certificate_verification_logs',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('certificate_id', sa.UUID(), nullable=True),
        sa.Column('project_id', sa.UUID(), nullable=True),
        sa.Column('verification_code_entered', sa.String(length=100), nullable=True),
        sa.Column('verification_result', sa.String(length=30), nullable=False),
        sa.Column('verification_method', sa.String(length=30), server_default='qr', nullable=False),
        sa.Column('user_agent', sa.String(length=300), nullable=True),
        sa.Column('verified_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['certificate_id'], ['certificates.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_certificate_verification_logs_certificate_id'), 'certificate_verification_logs', ['certificate_id'], unique=False)
    op.create_index(op.f('ix_certificate_verification_logs_project_id'), 'certificate_verification_logs', ['project_id'], unique=False)
    op.create_index(op.f('ix_certificate_verification_logs_verification_code_entered'), 'certificate_verification_logs', ['verification_code_entered'], unique=False)
    op.create_index(op.f('ix_certificate_verification_logs_verification_result'), 'certificate_verification_logs', ['verification_result'], unique=False)
    op.create_index(op.f('ix_certificate_verification_logs_verified_at'), 'certificate_verification_logs', ['verified_at'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f('ix_certificate_verification_logs_verified_at'), table_name='certificate_verification_logs')
    op.drop_index(op.f('ix_certificate_verification_logs_verification_result'), table_name='certificate_verification_logs')
    op.drop_index(op.f('ix_certificate_verification_logs_verification_code_entered'), table_name='certificate_verification_logs')
    op.drop_index(op.f('ix_certificate_verification_logs_project_id'), table_name='certificate_verification_logs')
    op.drop_index(op.f('ix_certificate_verification_logs_certificate_id'), table_name='certificate_verification_logs')
    op.drop_table('certificate_verification_logs')

    op.drop_index(op.f('ix_certificates_verification_status'), table_name='certificates')
    op.drop_index(op.f('ix_certificates_verification_token_hash'), table_name='certificates')
    op.drop_index(op.f('ix_certificates_verification_code'), table_name='certificates')
    op.drop_column('certificates', 'verification_enabled')
    op.drop_column('certificates', 'revocation_reason')
    op.drop_column('certificates', 'revoked_at')
    op.drop_column('certificates', 'issued_at')
    op.drop_column('certificates', 'verification_status')
    op.drop_column('certificates', 'verification_token_hash')
    op.drop_column('certificates', 'verification_code')
