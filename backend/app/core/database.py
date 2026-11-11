"""Database Session & Engine Management Module."""
import asyncio
from pathlib import Path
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

# Base class for SQLAlchemy models
Base = declarative_base()

is_fallback_active = False


def _create_engine_for_url(url: str):
    kwargs = {"echo": False, "future": True}
    if "sqlite" in url:
        kwargs["connect_args"] = {"check_same_thread": False}
    else:
        kwargs["poolclass"] = NullPool
    return create_async_engine(url, **kwargs)


# Configure Initial Async Engine
engine = _create_engine_for_url(settings.DATABASE_URL)

# Async session factory
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def initialize_database() -> None:
    """Initializes and verifies the database connection at startup.
    
    If the primary database connection fails and fallback is enabled, automatically
    activates a persistent SQLite async database to keep the application 100% operational.
    """
    global engine, AsyncSessionLocal, is_fallback_active
    import app.models  # Register models with Base
    
    # 1. Probe primary database
    primary_ok = False
    try:
        async def _probe():
            async with engine.connect() as conn:
                await conn.execute(text("SELECT 1"))
                
        await asyncio.wait_for(_probe(), timeout=3.0)
        primary_ok = True
        logger.info("Connected to primary database successfully.")
    except Exception as exc:
        logger.warning(f"Primary database connection check failed: {exc}")
        if settings.DATABASE_FALLBACK_SQLITE:
            logger.warning("Activating resilient SQLite fallback...")
            try:
                await engine.dispose()
            except Exception:
                pass
            
            storage_dir = Path(settings.STORAGE_ROOT)
            storage_dir.mkdir(parents=True, exist_ok=True)
            fallback_db_path = storage_dir / "certificateflow.db"
            fallback_url = f"sqlite+aiosqlite:///{fallback_db_path.resolve()}"
            
            engine = _create_engine_for_url(fallback_url)
            AsyncSessionLocal = async_sessionmaker(
                bind=engine,
                class_=AsyncSession,
                expire_on_commit=False,
                autoflush=False,
            )
            is_fallback_active = True
            primary_ok = True
            logger.info(f"SQLite fallback database activated at {fallback_url}")
        else:
            raise

    # 2. Auto-create schema on the active database
    if primary_ok:
        try:
            async with engine.begin() as conn:
                if "sqlite" in str(engine.url):
                    await conn.execute(text("PRAGMA foreign_keys = ON;"))
                await conn.run_sync(Base.metadata.create_all)
            logger.info("Database schema validated and ready.")
        except Exception as exc:
            logger.warning(f"Database schema auto-creation skipped or failed: {exc}")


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
            result: Dict[str, Any] = {
                "status": "connected",
                "latency_ms": latency_ms,
            }
            if is_fallback_active:
                result["mode"] = "sqlite_fallback"
            return result
    except Exception as exc:
        logger.warning(f"Database connectivity check failed: {str(exc)}")
        return {
            "status": "disconnected",
            "error": "Database unavailable or connection refused",
        }
