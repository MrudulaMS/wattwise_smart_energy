from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

RoomType = Literal[
    "Living Room",
    "Kitchen",
    "Bedroom",
    "Dining Room",
    "Bathroom",
    "Other",
]

ApplianceType = Literal[
    "AC",
    "Refrigerator",
    "Television",
    "Washing Machine",
    "Ceiling Fan",
    "Lights",
    "Water Heater",
    "Other",
]

ReadingSource = Literal["manual_entry", "appliance_estimate"]


# ----------------------------------------------------------------------------
# Auth & Profile
# ----------------------------------------------------------------------------
class LocalSignupRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(min_length=1, max_length=120)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please provide a valid email address.")
        return cleaned


class LocalLoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=120)
    default_rate_per_unit: float | None = Field(default=None, ge=0, le=100)
    household_members: int | None = Field(default=None, ge=1, le=30)


class ProfileOut(BaseModel):
    id: str
    user_id: str
    email: str | None = None
    display_name: str
    default_rate_per_unit: float
    household_members: int
    created_at: datetime
    updated_at: datetime


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    profile: ProfileOut


# ----------------------------------------------------------------------------
# Rooms
# ----------------------------------------------------------------------------
class RoomCreate(BaseModel):
    room_name: str = Field(min_length=1, max_length=100)
    room_type: RoomType


class RoomUpdate(BaseModel):
    room_name: str | None = Field(default=None, min_length=1, max_length=100)
    room_type: RoomType | None = None


class ApplianceOut(BaseModel):
    id: str
    room_id: str
    room_name: str | None = None
    appliance_name: str
    appliance_type: ApplianceType
    rated_power_watts: float
    estimated_hours_per_day: float
    estimated_days_per_month: int
    is_enabled: bool
    estimated_monthly_kwh: float
    estimated_monthly_cost_inr: float
    data_source: str = "appliance_estimate"
    created_at: datetime
    updated_at: datetime


class RoomSummaryOut(BaseModel):
    id: str
    room_name: str
    room_type: RoomType
    appliance_count: int
    active_appliance_count: int
    estimated_monthly_kwh: float
    estimated_monthly_cost_inr: float
    recorded_readings_kwh: float
    appliances: list[ApplianceOut] = []
    usage_summary: str
    created_at: datetime
    updated_at: datetime


# ----------------------------------------------------------------------------
# Appliances
# ----------------------------------------------------------------------------
class ApplianceCreate(BaseModel):
    room_id: str
    appliance_name: str = Field(min_length=1, max_length=120)
    appliance_type: ApplianceType
    rated_power_watts: float = Field(ge=0, le=50000)
    estimated_hours_per_day: float = Field(ge=0, le=24)
    estimated_days_per_month: int = Field(ge=0, le=31)
    is_enabled: bool = True


class ApplianceUpdate(BaseModel):
    room_id: str | None = None
    appliance_name: str | None = Field(default=None, min_length=1, max_length=120)
    appliance_type: ApplianceType | None = None
    rated_power_watts: float | None = Field(default=None, ge=0, le=50000)
    estimated_hours_per_day: float | None = Field(default=None, ge=0, le=24)
    estimated_days_per_month: int | None = Field(default=None, ge=0, le=31)
    is_enabled: bool | None = None


# ----------------------------------------------------------------------------
# Energy Readings
# ----------------------------------------------------------------------------
class ReadingCreate(BaseModel):
    appliance_id: str | None = None
    room_id: str | None = None
    consumption_kwh: float = Field(ge=0, le=100000)
    reading_date: date
    source: ReadingSource = "manual_entry"
    notes: str | None = Field(default=None, max_length=500)


class ReadingOut(BaseModel):
    id: str
    appliance_id: str | None
    room_id: str | None
    appliance_name: str | None = None
    room_name: str | None = None
    consumption_kwh: float
    reading_date: date
    source: ReadingSource
    notes: str | None
    created_at: datetime


# ----------------------------------------------------------------------------
# Bill Prediction
# ----------------------------------------------------------------------------
class BillPredictRequest(BaseModel):
    monthly_units: float = Field(ge=0, le=100000)
    billing_days: int = Field(ge=1, le=365)
    rate_per_unit: float = Field(ge=0, le=500)
    fixed_charge: float = Field(default=0.0, ge=0, le=50000)
    previous_month_units: float | None = Field(default=None, ge=0, le=100000)


class BillPredictResponse(BaseModel):
    id: str | None = None
    monthly_units: float
    billing_days: int
    rate_per_unit: float
    fixed_charge: float
    previous_month_units: float | None = None
    estimated_energy_charge: float
    estimated_total_bill: float
    daily_average_units: float
    daily_average_cost: float
    usage_change_percent: float | None = None
    tips: list[str]
    disclaimer: str = (
        "Estimated calculation only based on your entered unit rate and fixed charge; not an official utility bill."
    )
    created_at: datetime | None = None


# ----------------------------------------------------------------------------
# Monthly Bills History
# ----------------------------------------------------------------------------
class MonthlyBillCreate(BaseModel):
    billing_month: str = Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    units_consumed: float = Field(ge=0, le=100000)
    actual_bill_amount: float = Field(ge=0, le=1000000)
    notes: str | None = Field(default=None, max_length=500)


class MonthlyBillOut(BaseModel):
    id: str
    billing_month: str
    units_consumed: float
    actual_bill_amount: float
    notes: str | None
    usage_change_percent: float | None = None
    created_at: datetime


# ----------------------------------------------------------------------------
# Analytics & Recommendations
# ----------------------------------------------------------------------------
class ConsumptionTrendPoint(BaseModel):
    label: str
    period_key: str
    consumption_kwh: float
    estimated_cost_inr: float
    data_source: str


class ApplianceBreakdownItem(BaseModel):
    appliance_id: str | None = None
    appliance_name: str
    appliance_type: str
    estimated_kwh: float
    recorded_kwh: float
    share_percent: float
    data_source: str


class RoomBreakdownItem(BaseModel):
    room_id: str
    room_name: str
    room_type: str
    appliance_count: int
    estimated_kwh: float
    recorded_kwh: float
    estimated_cost_inr: float
    data_source: str


class AnalyticsOverviewResponse(BaseModel):
    total_recorded_kwh: float
    total_estimated_appliance_kwh: float
    effective_monthly_kwh: float
    estimated_cost_inr: float
    daily_average_kwh: float
    previous_period_kwh: float | None = None
    period_change_percent: float | None = None
    efficiency_indicator: int | None = None
    data_origin: str
    room_count: int
    appliance_count: int
    active_appliance_count: int
    reading_count: int
    appliance_breakdown: list[ApplianceBreakdownItem]
    room_breakdown: list[RoomBreakdownItem]


class RecommendationOut(BaseModel):
    id: str
    title: str
    description: str
    category: Literal["Cooling", "Lighting", "Standby", "Monitoring", "Trends"]
    impact: Literal["High Impact", "Medium Impact", "Quick Win"]
    estimated_savings_inr: int | None = None
    based_on: str
