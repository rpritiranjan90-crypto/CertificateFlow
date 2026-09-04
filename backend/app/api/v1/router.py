"""API v1 Central Router."""
from fastapi import APIRouter
from app.api.v1.health import router as health_router
from app.api.v1.auth import router as auth_router
from app.api.v1.projects import router as projects_router
from app.api.v1.templates import router as templates_router
from app.api.v1.datasets import router as datasets_router

api_router = APIRouter()

# Register modular sub-routers
api_router.include_router(health_router, prefix="")
api_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
api_router.include_router(projects_router, prefix="/projects", tags=["Projects"])
api_router.include_router(templates_router, prefix="", tags=["Templates"])
api_router.include_router(datasets_router, prefix="", tags=["Datasets"])
# api_router.include_router(templates_router, prefix="/templates", tags=["Templates"])
# api_router.include_router(recipients_router, prefix="/recipients", tags=["Recipients"])
# api_router.include_router(campaigns_router, prefix="/campaigns", tags=["Campaigns"])
# api_router.include_router(verify_router, prefix="/verify", tags=["Verification"])
