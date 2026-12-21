"""Record the sender and support signup credits."""
from alembic import op
import sqlalchemy as sa

revision = "5dfd77afbb84"
down_revision = "50285f2601cd"


def upgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TYPE transactiontype ADD VALUE IF NOT EXISTS 'SIGNUP_BONUS'")
    with op.batch_alter_table("sessions") as batch:
        batch.add_column(sa.Column("requested_by", sa.Integer(), nullable=True))
        batch.create_foreign_key("fk_session_sender", "users", ["requested_by"], ["id"])


def downgrade():
    # Keep the enum value so existing signup transactions remain readable.
    with op.batch_alter_table("sessions") as batch:
        batch.drop_constraint("fk_session_sender", type_="foreignkey")
        batch.drop_column("requested_by")
