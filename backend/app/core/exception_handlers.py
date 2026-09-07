"""Centralized FastAPI Exception Handlers.

Ensures structured, consistent error responses across all API endpoints without leaking
internal stack traces, SQL queries, credentials, or file paths.
"""
from typing import Any, Dict, Union
from fastapi import Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.logging import logger


def _get_request_id(request: Request) -> str:
    """Safely extracts request_id from request state if available."""
    return getattr(request.state, "request_id", "unknown")


def _status_code_to_error_code(status_code: int) -> str:
    """Maps HTTP status code to uppercase alphanumeric error code."""
    codes = {
        400: "BAD_REQUEST",
        401: "UNAUTHORIZED",
        403: "FORBIDDEN",
        404: "NOT_FOUND",
        405: "METHOD_NOT_ALLOWED",
        409: "CONFLICT",
        422: "VALIDATION_ERROR",
        429: "RATE_LIMITED",
        500: "INTERNAL_SERVER_ERROR",
        502: "BAD_GATEWAY",
        503: "SERVICE_UNAVAILABLE",
    }
    return codes.get(status_code, f"HTTP_{status_code}")


from fastapi.encoders import jsonable_encoder


async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Handles Pydantic request validation errors."""
    request_id = _get_request_id(request)
    raw_errors = exc.errors()

    clean_errors = []
    for err in raw_errors:
        loc = err.get("loc", [])
        field_path = ".".join(str(item) for item in loc if item not in ("body", "query", "path"))
        clean_errors.append({
            "field": field_path or "root",
            "message": str(err.get("msg", "Invalid value")),
            "type": str(err.get("type", "value_error")),
        })

    logger.warning(
        f"[{request_id}] Validation error on {request.method} {request.url.path}: {clean_errors}"
    )

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": jsonable_encoder(raw_errors),
            "error": {
                "code": "VALIDATION_ERROR",
                "message": "Request validation failed.",
                "details": clean_errors,
                "request_id": request_id,
            },
        },
    )


async def http_exception_handler(
    request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    """Handles standard HTTPExceptions."""
    request_id = _get_request_id(request)
    error_code = _status_code_to_error_code(exc.status_code)
    detail_msg = str(exc.detail) if exc.detail else "An HTTP error occurred."

    if exc.status_code >= 500:
        logger.error(
            f"[{request_id}] HTTP {exc.status_code} on {request.method} {request.url.path}: {detail_msg}"
        )
    else:
        logger.info(
            f"[{request_id}] HTTP {exc.status_code} on {request.method} {request.url.path}: {detail_msg}"
        )

    headers = getattr(exc, "headers", None) or {}

    return JSONResponse(
        status_code=exc.status_code,
        headers=headers,
        content={
            "detail": detail_msg,
            "error": {
                "code": error_code,
                "message": detail_msg,
                "request_id": request_id,
            },
        },
    )


async def sqlalchemy_exception_handler(
    request: Request, exc: SQLAlchemyError
) -> JSONResponse:
    """Handles database exceptions without leaking table structures, queries, or credentials."""
    request_id = _get_request_id(request)
    logger.error(
        f"[{request_id}] Database error on {request.method} {request.url.path}: {str(exc)}",
        exc_info=True,
    )

    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": "A database error occurred. Please try again later.",
            "error": {
                "code": "DATABASE_ERROR",
                "message": "A database error occurred. Please try again later.",
                "request_id": request_id,
            },
        },
    )


async def generic_exception_handler(
    request: Request, exc: Exception
) -> JSONResponse:
    """Catch-all unhandled exception handler."""
    request_id = _get_request_id(request)
    logger.error(
        f"[{request_id}] Unhandled error on {request.method} {request.url.path}: {str(exc)}",
        exc_info=True,
    )

    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": "An unexpected error occurred. Please try again later.",
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "An unexpected error occurred. Please try again later.",
                "request_id": request_id,
            },
        },
    )
