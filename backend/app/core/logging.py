"""Structured Logging Module for CertificateFlow.

Ensures no secrets, passwords, tokens, or encryption keys are ever leaked in console logs.
"""
import logging
import re
import sys
from typing import Any, List

# Comprehensive regex patterns to filter out secrets
SENSITIVE_PATTERNS: List[re.Pattern] = [
    re.compile(r"(password['\"]?\s*[:=]\s*['\"])[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"(secret['\"]?\s*[:=]\s*['\"])[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"(token['\"]?\s*[:=]\s*['\"])[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"(authorization['\"]?\s*[:=]\s*['\"]Bearer\s+)[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"(Bearer\s+)[a-zA-Z0-9\-_.]+", re.IGNORECASE),
    re.compile(r"(encrypted_secret['\"]?\s*[:=]\s*['\"])[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"(encryption_key['\"]?\s*[:=]\s*['\"])[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"(smtp_password['\"]?\s*[:=]\s*['\"])[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"(token_hash['\"]?\s*[:=]\s*['\"])[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"(verification_token_hash['\"]?\s*[:=]\s*['\"])[^'\"]+(['\"])", re.IGNORECASE),
    re.compile(r"-----BEGIN [A-Z ]+ PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+ PRIVATE KEY-----"),
]


def redact_sensitive_text(text: str) -> str:
    """Redacts sensitive credentials, passwords, and tokens from a string."""
    if not isinstance(text, str):
        return text
    sanitized = text
    for pattern in SENSITIVE_PATTERNS:
        sanitized = pattern.sub(r"\1[REDACTED]\2" if r"\2" in pattern.pattern else "[REDACTED]", sanitized)
    return sanitized


class SensitiveDataFilter(logging.Filter):
    """Filters out passwords, tokens, and secrets from all log records."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            for pattern in SENSITIVE_PATTERNS:
                try:
                    record.msg = pattern.sub(r"\1[REDACTED]\2" if r"\2" in pattern.pattern else "[REDACTED]", record.msg)
                except Exception:
                    record.msg = pattern.sub("[REDACTED]", record.msg)

        if record.args:
            # Safely handle argument tuples
            args_list = list(record.args) if isinstance(record.args, tuple) else [record.args]
            sanitized_args = []
            for arg in args_list:
                if isinstance(arg, str):
                    for pattern in SENSITIVE_PATTERNS:
                        try:
                            arg = pattern.sub(r"\1[REDACTED]\2" if r"\2" in pattern.pattern else "[REDACTED]", arg)
                        except Exception:
                            arg = pattern.sub("[REDACTED]", arg)
                sanitized_args.append(arg)
            record.args = tuple(sanitized_args)
        return True


def setup_logging(log_level: str = "INFO") -> None:
    """Configures structured logging for application."""
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s:%(lineno)d - %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)
    handler.addFilter(SensitiveDataFilter())

    root_logger = logging.getLogger()
    root_logger.setLevel(getattr(logging, log_level.upper(), logging.INFO))

    # Remove existing handlers to avoid duplicates
    for h in root_logger.handlers[:]:
        root_logger.removeHandler(h)

    root_logger.addHandler(handler)

    # Set third-party loggers to warning
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("asyncpg").setLevel(logging.WARNING)


logger = logging.getLogger("certificateflow")
