from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db_session
from app.core.security import AuthenticatedUser
from app.models.entities import Appliance, EnergyReading, Room
from app.schemas.energy import ReadingCreate, ReadingOut

router = APIRouter(prefix="/api/readings", tags=["Energy Readings"])


@router.get("", response_model=list[ReadingOut])
def list_readings(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    room_id: UUID | None = Query(default=None),
    appliance_id: UUID | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    rooms = {
        r.id: r.room_name
        for r in db.query(Room).filter(Room.user_id == current_user.user_id).all()
    }
    appliances = {
        a.id: a.appliance_name
        for a in db.query(Appliance).filter(Appliance.user_id == current_user.user_id).all()
    }

    query = db.query(EnergyReading).filter(EnergyReading.user_id == current_user.user_id)
    if start_date:
        query = query.filter(EnergyReading.reading_date >= start_date)
    if end_date:
        query = query.filter(EnergyReading.reading_date <= end_date)
    if room_id:
        query = query.filter(EnergyReading.room_id == str(room_id))
    if appliance_id:
        query = query.filter(EnergyReading.appliance_id == str(appliance_id))

    readings = query.order_by(EnergyReading.reading_date.desc(), EnergyReading.created_at.desc()).all()
    return [
        ReadingOut(
            id=r.id,
            appliance_id=r.appliance_id,
            room_id=r.room_id,
            appliance_name=appliances.get(r.appliance_id) if r.appliance_id else None,
            room_name=rooms.get(r.room_id) if r.room_id else None,
            consumption_kwh=r.consumption_kwh,
            reading_date=r.reading_date,
            source=r.source,  # type: ignore[arg-type]
            notes=r.notes,
            created_at=r.created_at,
        )
        for r in readings
    ]


@router.post("", response_model=ReadingOut, status_code=status.HTTP_201_CREATED)
def create_reading(
    payload: ReadingCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    room_name: str | None = None
    appliance_name: str | None = None
    resolved_room_id = payload.room_id

    if payload.appliance_id:
        appliance = (
            db.query(Appliance)
            .filter(
                Appliance.id == payload.appliance_id,
                Appliance.user_id == current_user.user_id,
            )
            .first()
        )
        if not appliance:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Appliance not found for your account.",
            )
        appliance_name = appliance.appliance_name
        if resolved_room_id is None:
            resolved_room_id = appliance.room_id

    if resolved_room_id:
        room = (
            db.query(Room)
            .filter(Room.id == resolved_room_id, Room.user_id == current_user.user_id)
            .first()
        )
        if not room:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Room not found for your account.",
            )
        room_name = room.room_name

    reading = EnergyReading(
        user_id=current_user.user_id,
        appliance_id=payload.appliance_id,
        room_id=resolved_room_id,
        consumption_kwh=round(payload.consumption_kwh, 3),
        reading_date=payload.reading_date,
        source=payload.source,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)

    return ReadingOut(
        id=reading.id,
        appliance_id=reading.appliance_id,
        room_id=reading.room_id,
        appliance_name=appliance_name,
        room_name=room_name,
        consumption_kwh=reading.consumption_kwh,
        reading_date=reading.reading_date,
        source=reading.source,  # type: ignore[arg-type]
        notes=reading.notes,
        created_at=reading.created_at,
    )
