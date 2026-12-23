"""Runs migrations against DATABASE_URL, as the database owner, never as the API."""

import os

from alembic import context
from sqlalchemy import create_engine, pool


def database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise SystemExit("Set DATABASE_URL to the database to migrate.")
    return url.replace("postgresql://", "postgresql+psycopg://", 1)


def run() -> None:
    # A failed connection ends the deploy instead of hanging it.
    engine = create_engine(
        database_url(), poolclass=pool.NullPool, connect_args={"connect_timeout": 10}
    )
    with engine.connect() as connection:
        # Alembic's own version table lives in our schema too, out of the Data API.
        connection.exec_driver_sql("CREATE SCHEMA IF NOT EXISTS whence")
        connection.commit()
        context.configure(connection=connection, version_table_schema="whence")
        with context.begin_transaction():
            # Give up on a lock another session holds after 30 seconds. No statement
            # timeout: building an index on a large table can take longer.
            connection.exec_driver_sql("SET LOCAL lock_timeout = '30s'")
            context.run_migrations()


run()
