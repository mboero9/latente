"""Track welcome emails independently from administrative subscription notices."""
from alembic import op
import sqlalchemy as sa

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade():
    columns = {col["name"] for col in sa.inspect(op.get_bind()).get_columns("sports_subscribers")}
    if "welcome_sent_at" not in columns:
        op.add_column("sports_subscribers", sa.Column(
            "welcome_sent_at", sa.DateTime(timezone=True), nullable=True))
    if "welcome_retry_after" not in columns:
        op.add_column("sports_subscribers", sa.Column(
            "welcome_retry_after", sa.DateTime(timezone=True), nullable=True))


def downgrade():
    columns = {col["name"] for col in sa.inspect(op.get_bind()).get_columns("sports_subscribers")}
    if "welcome_retry_after" in columns:
        op.drop_column("sports_subscribers", "welcome_retry_after")
    if "welcome_sent_at" in columns:
        op.drop_column("sports_subscribers", "welcome_sent_at")
