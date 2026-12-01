from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db_session
from app.core.security import AuthenticatedUser
from app.models.entities import Appliance, EnergyReading, Room
from app.schemas.energy import (
    AnalyticsOverviewResponse,
    ApplianceBreakdownItem,
    ConsumptionTrendPoint,
    RoomBreakdownItem,
)
from app.services.analytics import (
    build_analytics_overview,
    build_appliance_breakdown,
    build_consumption_trend,
    build_room_breakdown,
)
from app.services.calculations import ensure_profile

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/overview", response_model=AnalyticsOverviewResponse)
def get_analytics_overview(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    return build_analytics_overview(
        db=db,
        user_id=current_user.user_id,
        rate_per_unit=profile.default_rate_per_unit,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/consumption", response_model=list[ConsumptionTrendPoint])
def get_consumption_trend(
    period: Literal["daily", "monthly"] = Query(default="daily"),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    return build_consumption_trend(
        db=db,
        user_id=current_user.user_id,
        rate_per_unit=profile.default_rate_per_unit,
        period=period,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/appliances", response_model=list[ApplianceBreakdownItem])
def get_appliance_analytics(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    appliances = db.query(Appliance).filter(Appliance.user_id == current_user.user_id).all()
    readings_query = db.query(EnergyReading).filter(EnergyReading.user_id == current_user.user_id)
    if start_date:
        readings_query = readings_query.filter(EnergyReading.reading_date >= start_date)
    if end_date:
        readings_query = readings_query.filter(EnergyReading.reading_date <= end_date)
    readings = readings_query.all()
    return build_appliance_breakdown(appliances=appliances, readings=readings)


@router.get("/rooms", response_model=list[RoomBreakdownItem])
def get_room_analytics(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    rooms = db.query(Room).filter(Room.user_id == current_user.user_id).all()
    appliances = db.query(Appliance).filter(Appliance.user_id == current_user.user_id).all()
    readings_query = db.query(EnergyReading).filter(EnergyReading.user_id == current_user.user_id)
    if start_date:
        readings_query = readings_query.filter(EnergyReading.reading_date >= start_date)
    if end_date:
        readings_query = readings_query.filter(EnergyReading.reading_date <= end_date)
    readings = readings_query.all()
    return build_room_breakdown(
        rooms=rooms,
        appliances=appliances,
        readings=readings,
        rate_per_unit=profile.default_rate_per_unit,
    )
