from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db_session
from app.core.security import AuthenticatedUser
from app.models.entities import Appliance, Room
from app.schemas.energy import ApplianceCreate, ApplianceOut, ApplianceUpdate
from app.services.calculations import appliance_to_out, ensure_profile

router = APIRouter(prefix="/api/appliances", tags=["Appliances"])


@router.get("", response_model=list[ApplianceOut])
def list_appliances(
    room_id: UUID | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    rooms = db.query(Room).filter(Room.user_id == current_user.user_id).all()
    room_names = {r.id: r.room_name for r in rooms}

    query = db.query(Appliance).filter(Appliance.user_id == current_user.user_id)
    if room_id:
        query = query.filter(Appliance.room_id == str(room_id))

    appliances = query.order_by(Appliance.created_at.asc()).all()
    return [
        appliance_to_out(
            a,
            rate_per_unit=profile.default_rate_per_unit,
            room_name=room_names.get(a.room_id),
        )
        for a in appliances
    ]


@router.post("", response_model=ApplianceOut, status_code=status.HTTP_201_CREATED)
def create_appliance(
    payload: ApplianceCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    room = (
        db.query(Room)
        .filter(Room.id == payload.room_id, Room.user_id == current_user.user_id)
        .first()
    )
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected room not found for your account.",
        )

    appliance = Appliance(
        user_id=current_user.user_id,
        room_id=room.id,
        appliance_name=payload.appliance_name.strip(),
        appliance_type=payload.appliance_type,
        rated_power_watts=payload.rated_power_watts,
        estimated_hours_per_day=payload.estimated_hours_per_day,
        estimated_days_per_month=payload.estimated_days_per_month,
        is_enabled=payload.is_enabled,
    )
    db.add(appliance)
    db.commit()
    db.refresh(appliance)

    return appliance_to_out(
        appliance,
        rate_per_unit=profile.default_rate_per_unit,
        room_name=room.room_name,
    )


@router.get("/{appliance_id}", response_model=ApplianceOut)
def get_appliance(
    appliance_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    appliance = (
        db.query(Appliance)
        .filter(Appliance.id == str(appliance_id), Appliance.user_id == current_user.user_id)
        .first()
    )
    if not appliance:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appliance not found.")

    room = (
        db.query(Room)
        .filter(Room.id == appliance.room_id, Room.user_id == current_user.user_id)
        .first()
    )
    return appliance_to_out(
        appliance,
        rate_per_unit=profile.default_rate_per_unit,
        room_name=room.room_name if room else None,
    )


@router.put("/{appliance_id}", response_model=ApplianceOut)
def update_appliance(
    appliance_id: UUID,
    payload: ApplianceUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    appliance = (
        db.query(Appliance)
        .filter(Appliance.id == str(appliance_id), Appliance.user_id == current_user.user_id)
        .first()
    )
    if not appliance:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appliance not found.")

    if payload.room_id is not None:
        target_room = (
            db.query(Room)
            .filter(Room.id == payload.room_id, Room.user_id == current_user.user_id)
            .first()
        )
        if not target_room:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Target room not found for your account.",
            )
        appliance.room_id = target_room.id

    if payload.appliance_name is not None:
        appliance.appliance_name = payload.appliance_name.strip()
    if payload.appliance_type is not None:
        appliance.appliance_type = payload.appliance_type
    if payload.rated_power_watts is not None:
        appliance.rated_power_watts = payload.rated_power_watts
    if payload.estimated_hours_per_day is not None:
        appliance.estimated_hours_per_day = payload.estimated_hours_per_day
    if payload.estimated_days_per_month is not None:
        appliance.estimated_days_per_month = payload.estimated_days_per_month
    if payload.is_enabled is not None:
        appliance.is_enabled = payload.is_enabled

    db.commit()
    db.refresh(appliance)

    room = (
        db.query(Room)
        .filter(Room.id == appliance.room_id, Room.user_id == current_user.user_id)
        .first()
    )
    return appliance_to_out(
        appliance,
        rate_per_unit=profile.default_rate_per_unit,
        room_name=room.room_name if room else None,
    )


@router.delete("/{appliance_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_appliance(
    appliance_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    appliance = (
        db.query(Appliance)
        .filter(Appliance.id == str(appliance_id), Appliance.user_id == current_user.user_id)
        .first()
    )
    if not appliance:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appliance not found.")

    db.delete(appliance)
    db.commit()
