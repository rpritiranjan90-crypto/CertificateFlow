"""Application Configuration Module."""
import os
from typing import List, Union
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

    # Core Application Settings
    APP_NAME: str = "CertificateFlow"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    TESTING: bool = False
    API_V1_STR: str = "/api/v1"
    PUBLIC_APP_URL: str = "http://localhost:5173"
    
    # Security (Defaults for dev; must be set in production)
    SECRET_KEY: str = "dev_secret_key_change_in_production_87364823467"
    ENCRYPTION_KEY: str = "dev_encryption_key_change_in_prod_32chars=="
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ALGORITHM: str = "HS256"

    # Cookie Security
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"
    COOKIE_DOMAIN: Union[str, None] = None

    # Database Configuration
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/certificateflow"
    DATABASE_FALLBACK_SQLITE: bool = True
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_TIMEOUT: float = 30.0
    DB_POOL_RECYCLE: int = 1800

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def assemble_database_url(cls, v: str) -> str:
        if isinstance(v, str):
            v_stripped = v.strip()
            if v_stripped.startswith("postgres://"):
                return v_stripped.replace("postgres://", "postgresql+asyncpg://", 1)
            elif v_stripped.startswith("postgresql://") and "+asyncpg" not in v_stripped:
                return v_stripped.replace("postgresql://", "postgresql+asyncpg://", 1)
            return v_stripped
        return v

    # Redis Queue Configuration
    REDIS_URL: str = "redis://localhost:6379/0"

    # CORS Configuration
    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "https://certificateflow.pages.dev",
    ]
    CORS_ALLOWED_METHODS: List[str] = ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"]
    CORS_ALLOWED_HEADERS: List[str] = ["*"]
    CORS_ALLOW_CREDENTIALS: bool = True

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    # Storage Paths
    STORAGE_ROOT: str = "./storage"
    UPLOAD_DIR: str = "./storage/uploads"
    CERTIFICATE_STORAGE_DIR: str = "./storage/certificates"
    MAX_UPLOAD_SIZE_MB: int = 10

    # Application Limits
    MAX_DATASET_ROWS: int = 10000
    MAX_EXPORT_ROWS: int = 10000
    MAX_REQUEST_SIZE_BYTES: int = 15 * 1024 * 1024  # 15 MB
    PAGE_SIZE_DEFAULT: int = 20
    PAGE_SIZE_MAX: int = 100

    # Logging & Auditing
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "text"
    AUDIT_LOG_RETENTION_DAYS: int = 365

    # Email & Worker Dispatch
    SMTP_TIMEOUT_SECONDS: float = 30.0
    SMTP_MAX_RETRIES: int = 3

    # Public Verification URL
    VERIFICATION_BASE_URL: str = "http://localhost:5173/verify"


# Singleton settings instance
settings = Settings()
