"""Health Check API Router."""
import asyncio
from datetime import datetime, timezone
from fastapi import APIRouter, status
from app.core.config import settings
from app.core.database import check_database_connection
from app.core.redis import check_redis_connection
from app.schemas.health import HealthResponse, ServiceHealth

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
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
