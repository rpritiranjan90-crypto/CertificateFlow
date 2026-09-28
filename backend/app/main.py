"""FastAPI Main Application Entrypoint."""
from contextlib import asynccontextmanager
from typing import AsyncGenerator
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.core.logging import setup_logging, logger
from app.core.startup import validate_environment
from app.core.middleware import RequestIdMiddleware, SecurityHeadersMiddleware
from app.core.exception_handlers import (
    validation_exception_handler,
    http_exception_handler,
    sqlalchemy_exception_handler,
    generic_exception_handler,
)
from app.api.v1.router import api_router
from app.api.v1.health import get_health


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application startup and shutdown event handler with environment validation."""
    setup_logging(log_level=settings.LOG_LEVEL)
    logger.info(f"Validating startup environment for {settings.APP_NAME} ({settings.ENVIRONMENT})...")
    validate_environment()
    logger.info(f"Starting {settings.APP_NAME} in {settings.ENVIRONMENT} mode [debug={settings.DEBUG}]...")
    
    # Initialize tables if SQLite or local development
    try:
        from app.core.database import Base, engine
        import app.models  # Register models
        from sqlalchemy import text
        async with engine.begin() as conn:
            if "sqlite" in settings.DATABASE_URL:
                await conn.execute(text("PRAGMA foreign_keys = ON;"))
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database schema validated and ready.")
    except Exception as exc:
        logger.warning(f"Database schema auto-creation skipped or failed: {exc}")

    yield
    logger.info(f"Shutting down {settings.APP_NAME}...")



app = FastAPI(
    title=settings.APP_NAME,
    description="Certificate Generator & Bulk Mailer REST API",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    openapi_url=f"{settings.API_V1_STR}/openapi.json" if settings.DEBUG else None,
    lifespan=lifespan,
)

# 1. Attach Request ID Middleware (Outer-most for timing & correlation)
app.add_middleware(RequestIdMiddleware)

# 2. Attach Security Headers Middleware
app.add_middleware(SecurityHeadersMiddleware)

# 3. Attach CORS Middleware (Restricted to configured origins)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
    allow_methods=settings.CORS_ALLOWED_METHODS,
    allow_headers=settings.CORS_ALLOWED_HEADERS,
)

# 4. Register Centralized Exception Handlers
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(SQLAlchemyError, sqlalchemy_exception_handler)
app.add_exception_handler(Exception, generic_exception_handler)


# Root-level health endpoint (Alias for /api/v1/health)
@app.get(
    "/health",
    tags=["Health"],
    summary="Root Health Check",
    include_in_schema=True,
)
async def root_health():
    return await get_health()


# Mount v1 API Router
app.include_router(api_router, prefix=settings.API_V1_STR)
