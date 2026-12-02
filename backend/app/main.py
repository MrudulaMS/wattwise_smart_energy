from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    routes_analytics,
    routes_appliances,
    routes_auth,
    routes_bills,
    routes_health,
    routes_predict,
    routes_readings,
    routes_rooms,
    routes_tips,
)
from app.core.config import get_settings
from app.database.session import Base, engine
import app.models.entities  # noqa: F401 - register ORM models before create_all


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    # Auto-create tables in local SQLite dev/test; in Supabase PostgreSQL, schema.sql handles tables & RLS
    if settings.DATABASE_URL.startswith("sqlite") and not settings.is_production:
        Base.metadata.create_all(bind=engine)
    yield


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="WattWise API",
        description=(
            "Backend REST API for WattWise — Smart Home Electricity Bill Predictor. "
            "Supports Supabase Auth + PostgreSQL, appliance/room management, energy readings, "
            "analytics, bill prediction, and monthly bill history."
        ),
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    app.include_router(routes_health.router)
    app.include_router(routes_auth.router)
    app.include_router(routes_rooms.router)
    app.include_router(routes_appliances.router)
    app.include_router(routes_readings.router)
    app.include_router(routes_analytics.router)
    app.include_router(routes_predict.router)
    app.include_router(routes_bills.router)
    app.include_router(routes_tips.router)

    return app


app = create_app()
