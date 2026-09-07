"""Environment and startup configuration validator.

Validates that critical security settings, storage directories, and production constraints
are strictly satisfied before the application starts accepting traffic.
"""
import os
from pathlib import Path
from typing import List

from app.core.config import settings
from app.core.logging import logger


class ConfigurationError(Exception):
    """Raised when environment or security configuration is invalid."""
    pass


def validate_environment() -> None:
    """Validates configuration at startup and fails fast on unsafe settings.
    
    NEVER logs or exposes actual secret values in error messages.
    """
    is_prod = settings.ENVIRONMENT.lower() == "production"
    errors: List[str] = []

    # 1. Secret Key Validation
    if not settings.SECRET_KEY or not settings.SECRET_KEY.strip():
        errors.append("SECRET_KEY is not configured.")
    elif is_prod:
        if "dev_secret_key" in settings.SECRET_KEY or len(settings.SECRET_KEY) < 32:
            errors.append("Insecure or default SECRET_KEY detected in production environment.")

    # 2. Encryption Key Validation
    if not settings.ENCRYPTION_KEY or not settings.ENCRYPTION_KEY.strip():
        errors.append("ENCRYPTION_KEY is not configured.")
    elif is_prod:
        if "dev_encryption_key" in settings.ENCRYPTION_KEY or len(settings.ENCRYPTION_KEY) < 16:
            errors.append("Insecure or default ENCRYPTION_KEY detected in production environment.")

    # 3. Debug Flag Validation in Production
    if is_prod and settings.DEBUG:
        errors.append("DEBUG mode must not be enabled in production environment.")

    # 4. CORS Origins Hardening
    cors_origins = settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else [settings.CORS_ORIGINS]
    if "*" in cors_origins and settings.CORS_ALLOW_CREDENTIALS:
        errors.append("CORS cannot allow wildcard '*' origin when allow_credentials=True.")

    # 5. Database URL Validation
    if not settings.DATABASE_URL or not settings.DATABASE_URL.strip():
        errors.append("DATABASE_URL is not configured.")

    # 6. Storage Directory Verification & Creation
    storage_dirs = [
        Path(settings.STORAGE_ROOT),
        Path(settings.UPLOAD_DIR),
        Path(settings.CERTIFICATE_STORAGE_DIR),
    ]

    for s_dir in storage_dirs:
        try:
            s_dir.mkdir(parents=True, exist_ok=True)
            # Verify write permissions by touching a temporary probe
            test_file = s_dir / ".write_test"
            test_file.write_text("ok")
            test_file.unlink(missing_ok=True)
        except Exception:
            errors.append(f"Storage directory '{s_dir.name}' is not writable or cannot be created.")

    if errors:
        error_msg = "; ".join(errors)
        logger.critical(f"Startup configuration validation failed: {error_msg}")
        raise ConfigurationError(f"Startup validation failed: {error_msg}")

    logger.info(
        f"Environment validation passed. "
        f"[env={settings.ENVIRONMENT}, debug={settings.DEBUG}, limits: max_dataset_rows={settings.MAX_DATASET_ROWS}]"
    )
