from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db_session
from app.core.config import Settings, get_settings
from app.core.security import (
    AuthenticatedUser,
    create_local_dev_token,
    hash_password,
    verify_password,
)
from app.models.entities import Appliance, LocalAuthAccount, Profile, Room
from app.schemas.energy import (
    AuthTokenResponse,
    LocalLoginRequest,
    LocalSignupRequest,
    ProfileOut,
    ProfileUpdate,
)
from app.services.calculations import ensure_profile

router = APIRouter(tags=["Auth & Profile"])


def _profile_to_out(profile: Profile, email: str | None = None) -> ProfileOut:
    return ProfileOut(
        id=profile.id,
        user_id=profile.user_id,
        email=email,
        display_name=profile.display_name,
        default_rate_per_unit=profile.default_rate_per_unit,
        household_members=profile.household_members,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


@router.post("/api/auth/signup", response_model=AuthTokenResponse, status_code=status.HTTP_201_CREATED)
def local_dev_signup(
    payload: LocalSignupRequest,
    db: Session = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
):
    if settings.auth_mode != "local_dev":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local signup is disabled when Supabase Auth or production mode is active.",
        )

    existing = (
        db.query(LocalAuthAccount)
        .filter(LocalAuthAccount.email == payload.email)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    account = LocalAuthAccount(
        email=payload.email,
        display_name=payload.display_name.strip(),
        password_hash=hash_password(payload.password),
    )
    db.add(account)
    db.commit()
    db.refresh(account)

    profile = Profile(
        user_id=account.id,
        display_name=account.display_name,
        default_rate_per_unit=7.8,
        household_members=1,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)

    token = create_local_dev_token(
        user_id=account.id,
        email=account.email,
        display_name=account.display_name,
        settings=settings,
    )
    return AuthTokenResponse(
        access_token=token,
        profile=_profile_to_out(profile, email=account.email),
    )


@router.post("/api/auth/login", response_model=AuthTokenResponse)
def local_dev_login(
    payload: LocalLoginRequest,
    db: Session = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
):
    if settings.auth_mode != "local_dev":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local login is disabled when Supabase Auth or production mode is active.",
        )

    account = (
        db.query(LocalAuthAccount)
        .filter(LocalAuthAccount.email == payload.email)
        .first()
    )
    if not account or not verify_password(payload.password, account.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    profile = db.query(Profile).filter(Profile.user_id == account.id).first()
    if not profile:
        profile = Profile(
            user_id=account.id,
            display_name=account.display_name,
            default_rate_per_unit=7.8,
            household_members=1,
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)

    token = create_local_dev_token(
        user_id=account.id,
        email=account.email,
        display_name=account.display_name,
        settings=settings,
    )
    return AuthTokenResponse(
        access_token=token,
        profile=_profile_to_out(profile, email=account.email),
    )


@router.get("/api/profile", response_model=ProfileOut)
def get_my_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    return _profile_to_out(profile, email=current_user.email)


@router.put("/api/profile", response_model=ProfileOut)
def update_my_profile(
    payload: ProfileUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    if payload.display_name is not None:
        profile.display_name = payload.display_name.strip()
    if payload.default_rate_per_unit is not None:
        profile.default_rate_per_unit = round(payload.default_rate_per_unit, 2)
    if payload.household_members is not None:
        profile.household_members = payload.household_members

    db.commit()
    db.refresh(profile)
    return _profile_to_out(profile, email=current_user.email)


@router.post("/api/setup/starter-home")
def create_starter_home_template(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    """
    Explicitly lets a new user populate starter rooms and sample-rated appliances
    into their own isolated database rows instead of starting from an empty state.
    """
    existing_rooms = db.query(Room).filter(Room.user_id == current_user.user_id).count()
    if existing_rooms > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Your household already has rooms configured.",
        )

    ensure_profile(db, current_user)

    starter_rooms = [
        ("Living Room", "Living Room"),
        ("Kitchen", "Kitchen"),
        ("Bedroom", "Bedroom"),
        ("Dining Room", "Dining Room"),
    ]
    room_map: dict[str, Room] = {}
    for name, rtype in starter_rooms:
        room = Room(user_id=current_user.user_id, room_name=name, room_type=rtype)
        db.add(room)
        db.flush()
        room_map[rtype] = room

    starter_appliances = [
        ("Living Room", "Split Air Conditioner", "AC", 1350, 4.0, 26, True),
        ("Living Room", "Smart OLED TV", "Television", 125, 3.5, 30, True),
        ("Living Room", "Living LED Lights", "Lights", 48, 5.0, 30, True),
        ("Living Room", "BLDC Ceiling Fan", "Ceiling Fan", 35, 8.0, 30, False),
        ("Kitchen", "Inverter Refrigerator", "Refrigerator", 150, 16.0, 30, True),
        ("Kitchen", "Front-Load Washing Machine", "Washing Machine", 520, 1.0, 20, True),
        ("Kitchen", "Kitchen Pendant Lights", "Lights", 36, 4.0, 30, True),
        ("Bedroom", "Bedroom Split AC", "AC", 1180, 5.0, 25, False),
        ("Bedroom", "Bedroom Ceiling Fan", "Ceiling Fan", 42, 9.0, 30, True),
        ("Dining Room", "Dining Chandelier LEDs", "Lights", 40, 3.0, 30, True),
        ("Dining Room", "Dining Ceiling Fan", "Ceiling Fan", 45, 4.0, 30, True),
    ]
    for rtype, name, atype, watts, hrs, days, enabled in starter_appliances:
        db.add(
            Appliance(
                user_id=current_user.user_id,
                room_id=room_map[rtype].id,
                appliance_name=name,
                appliance_type=atype,
                rated_power_watts=watts,
                estimated_hours_per_day=hrs,
                estimated_days_per_month=days,
                is_enabled=enabled,
            )
        )

    db.commit()
    return {
        "message": "Starter rooms and appliances added to your account.",
        "rooms_created": len(starter_rooms),
        "appliances_created": len(starter_appliances),
    }
