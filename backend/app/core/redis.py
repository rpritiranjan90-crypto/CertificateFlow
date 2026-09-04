"""Redis Connection & Health Check Module."""
import time
from typing import Dict, Any
import redis.asyncio as aioredis
from app.core.config import settings
from app.core.logging import logger


async def check_redis_connection() -> Dict[str, Any]:
    """Checks live Redis connectivity and measures response latency."""
    start_time = time.time()
    client = None
    try:
        client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            socket_timeout=2.0,
            socket_connect_timeout=2.0,
        )
        pong = await client.ping()
        latency_ms = round((time.time() - start_time) * 1000, 2)
        return {
            "status": "connected" if pong else "unexpected_response",
            "latency_ms": latency_ms,
        }
    except Exception as exc:
        logger.warning(f"Redis connectivity check failed: {str(exc)}")
        return {
            "status": "disconnected",
            "error": "Redis broker unavailable or connection refused",
        }
    finally:
        if client:
            await client.aclose()
