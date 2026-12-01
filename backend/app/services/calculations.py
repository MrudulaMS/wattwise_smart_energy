from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser
from app.models.entities import Appliance, Profile
from app.schemas.energy import ApplianceOut


def calculate_appliance_monthly_kwh(
    rated_power_watts: float,
    hours_per_day: float,
    days_per_month: int,
    is_enabled: bool = True,
) -> float:
    """
    Estimate monthly appliance energy in kWh:
    estimated_kwh = (rated_power_watts * hours_per_day * days_per_month) / 1000
    """
    if not is_enabled:
        return 0.0
    raw = (rated_power_watts * hours_per_day * days_per_month) / 1000.0
    return round(raw, 2)


def ensure_profile(db: Session, user: AuthenticatedUser) -> Profile:
    profile = db.query(Profile).filter(Profile.user_id == user.user_id).first()
    if profile is None:
        fallback_name = user.display_name or (user.email.split("@")[0] if user.email else "Homeowner")
        profile = Profile(
            user_id=user.user_id,
            display_name=fallback_name,
            default_rate_per_unit=7.8,
            household_members=1,
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def appliance_to_out(
    appliance: Appliance,
    rate_per_unit: float,
    room_name: str | None = None,
) -> ApplianceOut:
    est_kwh = calculate_appliance_monthly_kwh(
        appliance.rated_power_watts,
        appliance.estimated_hours_per_day,
        appliance.estimated_days_per_month,
        appliance.is_enabled,
    )
    est_cost = round(est_kwh * rate_per_unit, 2)
    return ApplianceOut(
        id=appliance.id,
        room_id=appliance.room_id,
        room_name=room_name,
        appliance_name=appliance.appliance_name,
        appliance_type=appliance.appliance_type,  # type: ignore[arg-type]
        rated_power_watts=appliance.rated_power_watts,
        estimated_hours_per_day=appliance.estimated_hours_per_day,
        estimated_days_per_month=appliance.estimated_days_per_month,
        is_enabled=appliance.is_enabled,
        estimated_monthly_kwh=est_kwh,
        estimated_monthly_cost_inr=est_cost,
        data_source="appliance_estimate",
        created_at=appliance.created_at,
        updated_at=appliance.updated_at,
    )
