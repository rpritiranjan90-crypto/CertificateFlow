"""Health Check & System Diagnostics API Router."""
import asyncio
import os
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any
from fastapi import APIRouter, Response, status

from app.core.config import settings
from app.core.database import check_database_connection
from app.core.redis import check_redis_connection
from app.schemas.health import (
    HealthResponse,
    LivenessResponse,
    ReadinessResponse,
    ServiceHealth,
)

router = APIRouter(tags=["Health"])


def _check_storage_writeability() -> Dict[str, Any]:
    """Verifies that storage directories are present and writable without leaking paths."""
    start_time = time.time()
    try:
        storage_root = Path(settings.STORAGE_ROOT)
        storage_root.mkdir(parents=True, exist_ok=True)
        probe = storage_root / ".health_probe"
        probe.write_text("health_check")
        probe.unlink(missing_ok=True)
        latency_ms = round((time.time() - start_time) * 1000, 2)
        return {
            "status": "ready",
            "latency_ms": latency_ms,
        }
    except Exception:
        return {
            "status": "unwritable",
            "error": "Storage subsystem is not writable or inaccessible.",
        }


@router.api_route(
    "/health/live",
    methods=["GET", "HEAD"],
    response_model=LivenessResponse,
    status_code=status.HTTP_200_OK,
    summary="Liveness Probe",
    description="Returns 200 OK if the application server process is running and accepting HTTP requests.",
)
async def get_liveness() -> LivenessResponse:
    return LivenessResponse(
        status="alive",
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@router.api_route(
    "/health/ready",
    methods=["GET", "HEAD"],
    response_model=ReadinessResponse,
    status_code=status.HTTP_200_OK,
    summary="Readiness Probe",
    description="Verifies database connectivity and storage directory writeability before routing traffic.",
)
async def get_readiness(response: Response) -> ReadinessResponse:
    db_result = await check_database_connection()
    storage_result = _check_storage_writeability()

    is_db_ok = db_result.get("status") == "connected"
    is_storage_ok = storage_result.get("status") == "ready"

    is_ready = is_db_ok and is_storage_ok
    if not is_ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return ReadinessResponse(
        status="ready" if is_ready else "not_ready",
        database=ServiceHealth(**db_result),
        storage=ServiceHealth(**storage_result),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@router.api_route(
    "/health",
    methods=["GET", "HEAD"],
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="System Health & Connectivity Check",
    description="Returns API status, environment mode, and live PostgreSQL & Redis connectivity metrics.",
)
async def get_health() -> HealthResponse:
    # Check DB and Redis concurrently
    db_result, redis_result = await asyncio.gather(
        check_database_connection(),
        check_redis_connection(),
    )

    return HealthResponse(
        status="ok",
        app_name=settings.APP_NAME,
        version="1.0.0",
        environment=settings.ENVIRONMENT,
        database=ServiceHealth(**db_result),
        redis=ServiceHealth(**redis_result),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
