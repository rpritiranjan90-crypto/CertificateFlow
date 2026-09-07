"""API v1 Central Router."""
from fastapi import APIRouter
from app.api.v1.health import router as health_router
from app.api.v1.auth import router as auth_router
from app.api.v1.projects import router as projects_router
from app.api.v1.templates import router as templates_router
from app.api.v1.datasets import router as datasets_router
from app.api.v1.certificates import router as certificates_router
from app.api.v1.email_campaigns import router as email_campaigns_router
from app.api.v1.verification import router as verification_router
from app.api.v1.analytics import router as analytics_router

api_router = APIRouter()

# Register modular sub-routers
api_router.include_router(health_router, prefix="")
api_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
api_router.include_router(projects_router, prefix="/projects", tags=["Projects"])
api_router.include_router(templates_router, prefix="", tags=["Templates"])
api_router.include_router(datasets_router, prefix="", tags=["Datasets"])
api_router.include_router(certificates_router, prefix="", tags=["Certificates"])
api_router.include_router(email_campaigns_router, prefix="", tags=["Email Campaigns"])
api_router.include_router(verification_router, prefix="", tags=["Verification"])
api_router.include_router(analytics_router, prefix="", tags=["Analytics & Reporting"])



