from alembic import context
from app.db import engine, Base
from app import models  # noqa: F401
from app import subscriptions  # noqa: F401 — new newsletter table
from app import newsletter_digest  # noqa: F401 — delivery table from migration 0009

if context.is_offline_mode():
    context.configure(url=engine.url, target_metadata=Base.metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()
else:
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            context.run_migrations()
