"""Tests for Alembic migrations using testcontainers."""

import os
import subprocess
import sys
from pathlib import Path

import pytest

SERVER_ROOT = Path(__file__).resolve().parents[1]


@pytest.mark.integration
def test_migrations_forward_and_back() -> None:
    """Spin up a Postgres container, run upgrade, then downgrade."""
    from testcontainers.postgres import PostgresContainer  # type: ignore[import-untyped]

    with PostgresContainer("postgres:16") as pg:
        db_url = pg.get_connection_url().replace("psycopg2", "asyncpg")
        env = {**os.environ, "DATABASE_URL": db_url}

        # Run upgrade
        result = subprocess.run(
            [sys.executable, "-m", "alembic", "upgrade", "head"],
            cwd=SERVER_ROOT,
            env=env,
            capture_output=True,
            text=True,
        )
        assert result.returncode == 0, f"alembic upgrade failed:\n{result.stderr}"

        # Run downgrade
        result = subprocess.run(
            [sys.executable, "-m", "alembic", "downgrade", "base"],
            cwd=SERVER_ROOT,
            env=env,
            capture_output=True,
            text=True,
        )
        assert result.returncode == 0, f"alembic downgrade failed:\n{result.stderr}"


@pytest.mark.integration
def test_migrations_idempotent() -> None:
    """Running upgrade twice should not fail."""
    from testcontainers.postgres import PostgresContainer  # type: ignore[import-untyped]

    with PostgresContainer("postgres:16") as pg:
        db_url = pg.get_connection_url().replace("psycopg2", "asyncpg")
        env = {**os.environ, "DATABASE_URL": db_url}

        for _ in range(2):
            result = subprocess.run(
                [sys.executable, "-m", "alembic", "upgrade", "head"],
                cwd=SERVER_ROOT,
                env=env,
                capture_output=True,
                text=True,
            )
            assert result.returncode == 0, f"alembic upgrade failed:\n{result.stderr}"
