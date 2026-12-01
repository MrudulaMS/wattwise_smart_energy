import uuid
from datetime import date, datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid_str() -> str:
    return str(uuid.uuid4())


class LocalAuthAccount(Base):
    """Used strictly in local offline development mode when Supabase Auth is not configured."""

    __tablename__ = "local_auth_accounts"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=_uuid_str)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class Profile(Base):
    __tablename__ = "profiles"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False, default="Homeowner")
    default_rate_per_unit: Mapped[float] = mapped_column(Float, nullable=False, default=7.8)
    household_members: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )


class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), nullable=False, index=True)
    room_name: Mapped[str] = mapped_column(String(100), nullable=False)
    room_type: Mapped[str] = mapped_column(String(40), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    appliances: Mapped[list["Appliance"]] = relationship(
        "Appliance", back_populates="room", cascade="all, delete-orphan"
    )


class Appliance(Base):
    __tablename__ = "appliances"
    __table_args__ = (
        CheckConstraint("rated_power_watts >= 0", name="ck_appliance_watts_nonneg"),
        CheckConstraint(
            "estimated_hours_per_day >= 0 AND estimated_hours_per_day <= 24",
            name="ck_appliance_hours_range",
        ),
        CheckConstraint(
            "estimated_days_per_month >= 0 AND estimated_days_per_month <= 31",
            name="ck_appliance_days_range",
        ),
    )

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), nullable=False, index=True)
    room_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False, index=True
    )
    appliance_name: Mapped[str] = mapped_column(String(120), nullable=False)
    appliance_type: Mapped[str] = mapped_column(String(40), nullable=False)
    rated_power_watts: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_hours_per_day: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_days_per_month: Mapped[int] = mapped_column(Integer, nullable=False)
    is_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    room: Mapped["Room"] = relationship("Room", back_populates="appliances")


class EnergyReading(Base):
    __tablename__ = "energy_readings"
    __table_args__ = (
        CheckConstraint("consumption_kwh >= 0", name="ck_reading_kwh_nonneg"),
        CheckConstraint(
            "source IN ('manual_entry', 'appliance_estimate')",
            name="ck_reading_source_valid",
        ),
    )

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), nullable=False, index=True)
    appliance_id: Mapped[str | None] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("appliances.id", ondelete="SET NULL"), nullable=True, index=True
    )
    room_id: Mapped[str | None] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("rooms.id", ondelete="SET NULL"), nullable=True, index=True
    )
    consumption_kwh: Mapped[float] = mapped_column(Float, nullable=False)
    reading_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    source: Mapped[str] = mapped_column(String(30), nullable=False, default="manual_entry")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class BillPrediction(Base):
    __tablename__ = "bill_predictions"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), nullable=False, index=True)
    units_kwh: Mapped[float] = mapped_column(Float, nullable=False)
    billing_days: Mapped[int] = mapped_column(Integer, nullable=False)
    rate_per_unit: Mapped[float] = mapped_column(Float, nullable=False)
    fixed_charge: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    previous_month_units: Mapped[float | None] = mapped_column(Float, nullable=True)
    estimated_energy_charge: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_total_bill: Mapped[float] = mapped_column(Float, nullable=False)
    daily_average_units: Mapped[float] = mapped_column(Float, nullable=False)
    daily_average_cost: Mapped[float] = mapped_column(Float, nullable=False)
    usage_change_percent: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class MonthlyBill(Base):
    __tablename__ = "monthly_bills"
    __table_args__ = (
        UniqueConstraint("user_id", "billing_month", name="uq_monthly_bills_user_month"),
        CheckConstraint("units_consumed >= 0", name="ck_bill_units_nonneg"),
        CheckConstraint("actual_bill_amount >= 0", name="ck_bill_amount_nonneg"),
    )

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), nullable=False, index=True)
    billing_month: Mapped[str] = mapped_column(String(7), nullable=False, index=True)
    units_consumed: Mapped[float] = mapped_column(Float, nullable=False)
    actual_bill_amount: Mapped[float] = mapped_column(Float, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
