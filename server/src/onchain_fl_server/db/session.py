"""Async SQLAlchemy session factory using asyncpg."""

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from onchain_fl_server.chain.config import get_settings

# Lazily initialised on first call to get_session()
_engine = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def _get_engine() -> object:
    global _engine, _session_factory
    if _engine is None:
        settings = get_settings()
        _engine = create_async_engine(
            settings.database_url,
            pool_pre_ping=True,
            pool_size=10,
            max_overflow=20,
        )
        _session_factory = async_sessionmaker(
            bind=_engine, class_=AsyncSession, expire_on_commit=False
        )
    return _engine


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency that yields an async DB session."""
    _get_engine()
    assert _session_factory is not None  # noqa: S101
    async with _session_factory() as session:
        yield session
