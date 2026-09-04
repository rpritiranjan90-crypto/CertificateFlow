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
    
    # Security (Defaults for dev; must be set in production)
    SECRET_KEY: str = "dev_secret_key_change_in_production_87364823467"
    ENCRYPTION_KEY: str = "dev_encryption_key_change_in_prod_32chars=="
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    ALGORITHM: str = "HS256"

    # Database Configuration
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/certificateflow"

    # Redis Queue Configuration
    REDIS_URL: str = "redis://localhost:6379/0"

    # CORS Configuration
    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    # Storage Paths
    UPLOAD_DIR: str = "./storage/uploads"
    CERTIFICATE_STORAGE_DIR: str = "./storage/certificates"
    MAX_UPLOAD_SIZE_MB: int = 10

    # Public Verification URL
    VERIFICATION_BASE_URL: str = "http://localhost:5173/verify"


# Singleton settings instance
settings = Settings()
