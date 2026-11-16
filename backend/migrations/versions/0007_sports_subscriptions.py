"""News and results newsletter subscription registration."""
from alembic import op
import sqlalchemy as sa

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None

def upgrade():
    # The production API also provisions this new table on startup, so an
    # Alembic run after deploy must not fail on an already-existing table.
    if sa.inspect(op.get_bind()).has_table("sports_subscribers"):
        return
    op.create_table(
        "sports_subscribers",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("first_name", sa.String(80), nullable=False),
        sa.Column("last_name", sa.String(80), nullable=False),
        sa.Column("email", sa.String(254), nullable=False),
        sa.Column("sports", sa.JSON(), nullable=False),
        sa.Column("send_news", sa.Boolean(), nullable=False),
        sa.Column("send_results", sa.Boolean(), nullable=False),
        sa.Column("frequency", sa.String(20), nullable=False),
        sa.Column("country", sa.String(80), nullable=True),
        sa.Column("favorite_team", sa.String(100), nullable=True),
        sa.Column("consent_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("consent_version", sa.String(20), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("notification_sent_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("email", name="uq_sports_subscribers_email"),
    )

def downgrade():
    op.drop_table("sports_subscribers")
