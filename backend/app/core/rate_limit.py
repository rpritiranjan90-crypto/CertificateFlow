"""Authentication & Endpoint Rate Limiter Module.

Implements sliding-window rate limiting to protect authentication, public verification,
and expensive endpoints from abuse and brute-force attacks.
"""
import time
from collections import defaultdict
from typing import Dict, List, Optional
from fastapi import HTTPException, Request, status
import redis.asyncio as aioredis

from app.core.config import settings
from app.core.logging import logger

# In-memory fallback sliding-window store: key -> List[timestamp]
_in_memory_rate_limit_store: Dict[str, List[float]] = defaultdict(list)


async def check_rate_limit(
    request: Request,
    max_requests: int = 10,
    window_seconds: int = 60,
    action_key: str = "general",
    force_in_tests: bool = False,
) -> None:
    """Enforces sliding-window rate limiting on sensitive and high-cost endpoints."""
    if settings.TESTING and not force_in_tests:
        return

    # Extract client IP address securely (support Cloudflare & proxies)
    client_ip = "127.0.0.1"
    if "cf-connecting-ip" in request.headers:
        client_ip = request.headers["cf-connecting-ip"].strip()
    elif "x-forwarded-for" in request.headers:
        client_ip = request.headers["x-forwarded-for"].split(",")[0].strip()
    elif request.client and request.client.host:
        client_ip = request.client.host

    rate_limit_key = f"ratelimit:{action_key}:{client_ip}"
    now = time.time()

    # Try Redis-backed rate limiting first
    redis_client = None
    try:
        redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            socket_timeout=1.0,
        )
        pipe = redis_client.pipeline()
        pipe.zremrangebyscore(rate_limit_key, 0, now - window_seconds)
        pipe.zadd(rate_limit_key, {str(now): now})
        pipe.zcard(rate_limit_key)
        pipe.expire(rate_limit_key, window_seconds + 5)
        results = await pipe.execute()
        request_count = results[2]

        if request_count > max_requests:
            logger.warning(f"Rate limit exceeded for IP {client_ip} on action '{action_key}'")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment before trying again.",
                headers={"Retry-After": str(window_seconds)},
            )
        return
    except HTTPException:
        raise
    except Exception:
        # Fallback to local in-memory sliding window
        pass
    finally:
        if redis_client:
            await redis_client.aclose()

    # Local in-memory sliding window fallback
    timestamps = _in_memory_rate_limit_store[rate_limit_key]
    _in_memory_rate_limit_store[rate_limit_key] = [
        ts for ts in timestamps if ts > (now - window_seconds)
    ]
    _in_memory_rate_limit_store[rate_limit_key].append(now)

    if len(_in_memory_rate_limit_store[rate_limit_key]) > max_requests:
        logger.warning(f"In-memory rate limit exceeded for IP {client_ip} on action '{action_key}'")
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please wait a moment before trying again.",
            headers={"Retry-After": str(window_seconds)},
        )
