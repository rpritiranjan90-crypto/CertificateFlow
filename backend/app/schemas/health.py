"""Health Check Response Schemas."""
from typing import Dict, Any, Optional
from pydantic import BaseModel, Field


class ServiceHealth(BaseModel):
    status: str = Field(..., description="Service connection status (connected/disconnected/ready/unwritable)")
    latency_ms: Optional[float] = Field(None, description="Response latency in milliseconds")
    error: Optional[str] = Field(None, description="Error message if disconnected")
    mode: Optional[str] = Field(None, description="Optional connection mode or fallback indicator")


class LivenessResponse(BaseModel):
    status: str = Field("alive", description="Process liveness indicator")
    timestamp: str = Field(..., description="ISO 8601 UTC timestamp")


class ReadinessResponse(BaseModel):
    status: str = Field(..., description="Overall readiness status ('ready' or 'not_ready')")
    database: ServiceHealth = Field(..., description="PostgreSQL database readiness")
    storage: ServiceHealth = Field(..., description="Local storage writeability readiness")
    timestamp: str = Field(..., description="ISO 8601 UTC timestamp")


class HealthResponse(BaseModel):
    status: str = Field("ok", description="Overall service status")
    app_name: str = Field(..., description="Application name")
    version: str = Field(..., description="API Version")
    environment: str = Field(..., description="Application runtime environment")
    database: ServiceHealth = Field(..., description="PostgreSQL database status")
    redis: ServiceHealth = Field(..., description="Redis queue broker status")
    timestamp: str = Field(..., description="ISO 8601 UTC timestamp")
