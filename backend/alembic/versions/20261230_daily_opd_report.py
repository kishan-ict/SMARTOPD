"""Add verified prescription quantity and dosage form fields.

Revision ID: 20261230_daily_opd
Revises: 989eb2659f71
"""
from alembic import op
import sqlalchemy as sa

revision = "20261230_daily_opd"
down_revision = "989eb2659f71"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("medications", sa.Column("dosage_form", sa.String(length=60), nullable=True))
    op.add_column("medications", sa.Column("quantity", sa.Float(), nullable=True))
    op.add_column("medications", sa.Column("quantity_unit", sa.String(length=60), nullable=True))


def downgrade() -> None:
    op.drop_column("medications", "quantity_unit")
    op.drop_column("medications", "quantity")
    op.drop_column("medications", "dosage_form")
