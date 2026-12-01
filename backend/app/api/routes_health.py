from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check(settings: Settings = Depends(get_settings)):
    return {
        "status": "ok",
        "service": "wattwise-api",
        "environment": settings.ENVIRONMENT,
        "auth_mode": settings.auth_mode,
    }


@router.get("/api/config")
def public_client_config(settings: Settings = Depends(get_settings)):
    """Non-secret runtime config so the frontend knows whether Supabase Auth or local dev auth is active."""
    return {
        "auth_mode": settings.auth_mode,
        "environment": settings.ENVIRONMENT,
    }
