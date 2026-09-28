"""Pytest Configuration & Fixtures."""
import os
import asyncio
import pytest
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.pool import StaticPool

import app.core.database as db_module
from app.core.config import settings
from app.core.database import Base
import app.models  # Ensure all models are registered

TEST_DB_FILE = "./test_suite.db"
TEST_DATABASE_URL = f"sqlite+aiosqlite:///{TEST_DB_FILE}"

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    echo=False,
    future=True,
    connect_args={"check_same_thread": False},
)

TestAsyncSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)

# Patch app.core.database to use test engine
db_module.engine = test_engine
db_module.AsyncSessionLocal = TestAsyncSessionLocal

@pytest.fixture(scope="session", autouse=True)
def setup_database():
    """Sets up the SQLite database schema for the test session and tears it down afterwards."""
    async def init_tables():
        async with test_engine.begin() as conn:
            # Enable SQLite foreign keys
            await conn.execute(text("PRAGMA foreign_keys = ON;"))
            await conn.run_sync(Base.metadata.create_all)

    async def drop_tables():
        async with test_engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
        await test_engine.dispose()
        if os.path.exists(TEST_DB_FILE):
            try:
                os.remove(TEST_DB_FILE)
            except OSError:
                pass

    asyncio.run(init_tables())
    yield
    asyncio.run(drop_tables())


@pytest.fixture(autouse=True)
def setup_test_environment():
    """Sets testing flag for all tests."""
    original_testing = settings.TESTING
    settings.TESTING = True
    yield
    settings.TESTING = original_testing

