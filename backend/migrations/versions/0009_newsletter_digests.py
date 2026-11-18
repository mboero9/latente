"""Persist a unique delivery attempt per subscriber and local schedule slot."""
from alembic import op
import sqlalchemy as sa

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade():
    if sa.inspect(op.get_bind()).has_table("subscriber_digest_deliveries"):
        return
    op.create_table(
        "subscriber_digest_deliveries",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("subscriber_id", sa.Integer(), sa.ForeignKey("sports_subscribers.id", ondelete="CASCADE"), nullable=False),
        sa.Column("slot", sa.String(40), nullable=False),
        sa.Column("status", sa.String(16), nullable=False, server_default="pending"),
        sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("claimed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("payload", sa.JSON(), nullable=True),
        sa.UniqueConstraint("subscriber_id", "slot", name="uq_subscriber_digest_slot"),
    )
    op.create_index("ix_digest_subscriber", "subscriber_digest_deliveries", ["subscriber_id"])


def downgrade():
    op.drop_index("ix_digest_subscriber", table_name="subscriber_digest_deliveries")
    op.drop_table("subscriber_digest_deliveries")
