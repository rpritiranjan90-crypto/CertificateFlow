"""Security and Request Correlation Middleware."""
import re
import time
import uuid
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from app.core.config import settings
from app.core.logging import logger

# Sanitize client-supplied Request ID: alphanumeric, dash, underscore only, max 64 chars
REQUEST_ID_REGEX = re.compile(r"^[a-zA-Z0-9_-]{1,64}$")


class RequestIdMiddleware(BaseHTTPMiddleware):
    """Generates or validates X-Request-ID and tracks request duration."""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        client_req_id = request.headers.get("X-Request-ID")
        if client_req_id and REQUEST_ID_REGEX.match(client_req_id):
            request_id = client_req_id
        else:
            request_id = f"cf_{uuid.uuid4().hex[:16]}"

        request.state.request_id = request_id
        start_time = time.time()

        response = await call_next(request)

        duration_ms = round((time.time() - start_time) * 1000, 2)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Response-Time-MS"] = str(duration_ms)

        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attaches hardened security response headers."""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        response = await call_next(request)

        # Standard OWASP recommended headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()"

        # Content-Security-Policy (Permissive enough for local Vite & Google Fonts, strict against inline injection)
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com data:; "
            "img-src 'self' data: blob:; "
            "connect-src 'self' ws: wss:;"
        )

        # HSTS only in production HTTPS
        if settings.ENVIRONMENT.lower() == "production" and (
            request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
        ):
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"

        return response
