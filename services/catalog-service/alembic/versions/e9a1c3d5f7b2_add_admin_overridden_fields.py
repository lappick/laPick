"""add_admin_overridden_fields

Revision ID: e9a1c3d5f7b2
Revises: d8e4b2c1a9f0
Create Date: 2026-12-14 13:35:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "e9a1c3d5f7b2"
down_revision: str | Sequence[str] | None = "d8e4b2c1a9f0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Add admin_overridden_fields lock list column to laptop_configuration."""
    op.add_column(
        "laptop_configuration",
        sa.Column(
            "admin_overridden_fields",
            postgresql.ARRAY(sa.String(length=64)),
            nullable=False,
            server_default="{}",
        ),
    )


def downgrade() -> None:
    """Remove admin_overridden_fields column from laptop_configuration."""
    op.drop_column("laptop_configuration", "admin_overridden_fields")
