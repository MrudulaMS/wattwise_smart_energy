from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db_session
from app.core.security import AuthenticatedUser
from app.models.entities import Appliance, EnergyReading, Room
from app.schemas.energy import RoomCreate, RoomSummaryOut, RoomUpdate
from app.services.calculations import appliance_to_out, ensure_profile

router = APIRouter(prefix="/api/rooms", tags=["Rooms"])


def _build_room_summary(
    db: Session,
    room: Room,
    rate_per_unit: float,
) -> RoomSummaryOut:
    appliances = (
        db.query(Appliance)
        .filter(Appliance.room_id == room.id, Appliance.user_id == room.user_id)
        .order_by(Appliance.created_at.asc())
        .all()
    )
    readings = (
        db.query(EnergyReading)
        .filter(EnergyReading.room_id == room.id, EnergyReading.user_id == room.user_id)
        .all()
    )

    appliance_outs = [
        appliance_to_out(a, rate_per_unit=rate_per_unit, room_name=room.room_name)
        for a in appliances
    ]
    est_kwh = round(sum(a.estimated_monthly_kwh for a in appliance_outs), 2)
    est_cost = round(sum(a.estimated_monthly_cost_inr for a in appliance_outs), 2)
    rec_kwh = round(sum(r.consumption_kwh for r in readings), 2)
    active_count = sum(1 for a in appliances if a.is_enabled)

    if len(appliances) == 0 and rec_kwh == 0:
        summary = "No appliances or readings recorded in this room yet."
    elif rec_kwh > 0:
        summary = f"{rec_kwh} kWh recorded from manual entries; {est_kwh} kWh/mo estimated from {active_count} active appliance(s)."
    else:
        summary = f"Estimated {est_kwh} kWh/month across {active_count} enabled appliance(s)."

    return RoomSummaryOut(
        id=room.id,
        room_name=room.room_name,
        room_type=room.room_type,  # type: ignore[arg-type]
        appliance_count=len(appliances),
        active_appliance_count=active_count,
        estimated_monthly_kwh=est_kwh,
        estimated_monthly_cost_inr=est_cost,
        recorded_readings_kwh=rec_kwh,
        appliances=appliance_outs,
        usage_summary=summary,
        created_at=room.created_at,
        updated_at=room.updated_at,
    )


@router.get("", response_model=list[RoomSummaryOut])
def list_rooms(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    rooms = (
        db.query(Room)
        .filter(Room.user_id == current_user.user_id)
        .order_by(Room.created_at.asc())
        .all()
    )
    return [_build_room_summary(db, room, profile.default_rate_per_unit) for room in rooms]


@router.post("", response_model=RoomSummaryOut, status_code=status.HTTP_201_CREATED)
def create_room(
    payload: RoomCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    room = Room(
        user_id=current_user.user_id,
        room_name=payload.room_name.strip(),
        room_type=payload.room_type,
    )
    db.add(room)
    db.commit()
    db.refresh(room)
    return _build_room_summary(db, room, profile.default_rate_per_unit)


@router.put("/{room_id}", response_model=RoomSummaryOut)
def update_room(
    room_id: UUID,
    payload: RoomUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    room = (
        db.query(Room)
        .filter(Room.id == str(room_id), Room.user_id == current_user.user_id)
        .first()
    )
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found.")

    if payload.room_name is not None:
        room.room_name = payload.room_name.strip()
    if payload.room_type is not None:
        room.room_type = payload.room_type

    db.commit()
    db.refresh(room)
    return _build_room_summary(db, room, profile.default_rate_per_unit)


@router.delete("/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_room(
    room_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    room = (
        db.query(Room)
        .filter(Room.id == str(room_id), Room.user_id == current_user.user_id)
        .first()
    )
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found.")

    db.delete(room)
    db.commit()
