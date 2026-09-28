"""Database Session & Engine Management Module."""
import time
from typing import AsyncGenerator, Dict, Any
from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import declarative_base
from sqlalchemy.pool import NullPool

from app.core.config import settings
from app.core.logging import logger

# Base class for SQLAlchemy models (models will be defined in Phase 2+)
Base = declarative_base()


engine_kwargs = {"echo": False, "future": True}
if "sqlite" in settings.DATABASE_URL:
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    engine_kwargs["poolclass"] = NullPool

# Configure Async Engine
engine = create_async_engine(
    settings.DATABASE_URL,
    **engine_kwargs,
)


# Async session factory
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency for obtaining async database sessions."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def check_database_connection() -> Dict[str, Any]:
    """Checks live database connectivity and measures response latency."""
    start_time = time.time()
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
            latency_ms = round((time.time() - start_time) * 1000, 2)
            return {
                "status": "connected",
                "latency_ms": latency_ms,
            }
    except Exception as exc:
        logger.warning(f"Database connectivity check failed: {str(exc)}")
        return {
            "status": "disconnected",
            "error": "Database unavailable or connection refused",
        }
