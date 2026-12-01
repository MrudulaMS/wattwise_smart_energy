from collections import defaultdict
from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.models.entities import Appliance, EnergyReading, MonthlyBill, Room
from app.schemas.energy import (
    AnalyticsOverviewResponse,
    ApplianceBreakdownItem,
    ConsumptionTrendPoint,
    RoomBreakdownItem,
)
from app.services.calculations import calculate_appliance_monthly_kwh


def build_analytics_overview(
    db: Session,
    user_id: str,
    rate_per_unit: float,
    start_date: date | None = None,
    end_date: date | None = None,
) -> AnalyticsOverviewResponse:
    rooms = db.query(Room).filter(Room.user_id == user_id).all()
    appliances = db.query(Appliance).filter(Appliance.user_id == user_id).all()

    readings_query = db.query(EnergyReading).filter(EnergyReading.user_id == user_id)
    if start_date is not None:
        readings_query = readings_query.filter(EnergyReading.reading_date >= start_date)
    if end_date is not None:
        readings_query = readings_query.filter(EnergyReading.reading_date <= end_date)
    readings = readings_query.all()

    total_recorded_kwh = round(sum(r.consumption_kwh for r in readings), 2)
    total_estimated_appliance_kwh = round(
        sum(
            calculate_appliance_monthly_kwh(
                a.rated_power_watts,
                a.estimated_hours_per_day,
                a.estimated_days_per_month,
                a.is_enabled,
            )
            for a in appliances
        ),
        2,
    )

    if total_recorded_kwh > 0 and total_estimated_appliance_kwh > 0:
        data_origin = "manual_readings_and_appliance_estimates"
        effective_monthly_kwh = total_recorded_kwh
    elif total_recorded_kwh > 0:
        data_origin = "manual_readings"
        effective_monthly_kwh = total_recorded_kwh
    elif total_estimated_appliance_kwh > 0:
        data_origin = "appliance_estimates"
        effective_monthly_kwh = total_estimated_appliance_kwh
    else:
        data_origin = "no_data"
        effective_monthly_kwh = 0.0

    # Determine day span for daily average
    if start_date and end_date and end_date >= start_date:
        day_span = max(1, (end_date - start_date).days + 1)
    elif readings:
        dates = [r.reading_date for r in readings]
        day_span = max(1, (max(dates) - min(dates)).days + 1)
        # If only one reading date exists, normalize monthly estimates to 30 days when using estimates
        if len(set(dates)) == 1 and data_origin == "appliance_estimates":
            day_span = 30
    else:
        day_span = 30

    if data_origin == "appliance_estimates":
        daily_average_kwh = round(effective_monthly_kwh / 30.0, 2)
    elif effective_monthly_kwh > 0:
        daily_average_kwh = round(effective_monthly_kwh / day_span, 2)
    else:
        daily_average_kwh = 0.0

    estimated_cost_inr = round(effective_monthly_kwh * rate_per_unit, 2)

    # Previous period comparison using MonthlyBill records or prior date window readings
    previous_period_kwh: float | None = None
    period_change_percent: float | None = None

    bills = (
        db.query(MonthlyBill)
        .filter(MonthlyBill.user_id == user_id)
        .order_by(MonthlyBill.billing_month.desc())
        .limit(2)
        .all()
    )
    if len(bills) >= 2 and bills[1].units_consumed > 0:
        previous_period_kwh = round(bills[1].units_consumed, 2)
        period_change_percent = round(
            ((bills[0].units_consumed - bills[1].units_consumed) / bills[1].units_consumed) * 100,
            2,
        )
    elif start_date and end_date and end_date >= start_date:
        span_days = (end_date - start_date).days + 1
        prev_end = start_date - timedelta(days=1)
        prev_start = prev_end - timedelta(days=span_days - 1)
        prev_readings = (
            db.query(EnergyReading)
            .filter(
                EnergyReading.user_id == user_id,
                EnergyReading.reading_date >= prev_start,
                EnergyReading.reading_date <= prev_end,
            )
            .all()
        )
        prev_sum = round(sum(r.consumption_kwh for r in prev_readings), 2)
        if prev_sum > 0:
            previous_period_kwh = prev_sum
            period_change_percent = round(((total_recorded_kwh - prev_sum) / prev_sum) * 100, 2)

    # Usage efficiency indicator (calculated transparently from user's effective daily usage, or None when empty)
    efficiency_indicator: int | None = None
    if effective_monthly_kwh > 0:
        # 100 baseline minus penalty for higher daily average usage (purely heuristic indicator)
        score = round(max(35, min(98, 100 - (daily_average_kwh * 1.4))))
        efficiency_indicator = int(score)

    appliance_breakdown = build_appliance_breakdown(
        appliances=appliances,
        readings=readings,
    )
    room_breakdown = build_room_breakdown(
        rooms=rooms,
        appliances=appliances,
        readings=readings,
        rate_per_unit=rate_per_unit,
    )

    return AnalyticsOverviewResponse(
        total_recorded_kwh=total_recorded_kwh,
        total_estimated_appliance_kwh=total_estimated_appliance_kwh,
        effective_monthly_kwh=round(effective_monthly_kwh, 2),
        estimated_cost_inr=estimated_cost_inr,
        daily_average_kwh=daily_average_kwh,
        previous_period_kwh=previous_period_kwh,
        period_change_percent=period_change_percent,
        efficiency_indicator=efficiency_indicator,
        data_origin=data_origin,
        room_count=len(rooms),
        appliance_count=len(appliances),
        active_appliance_count=sum(1 for a in appliances if a.is_enabled),
        reading_count=len(readings),
        appliance_breakdown=appliance_breakdown,
        room_breakdown=room_breakdown,
    )


def build_appliance_breakdown(
    appliances: list[Appliance],
    readings: list[EnergyReading],
) -> list[ApplianceBreakdownItem]:
    recorded_by_app: dict[str, float] = defaultdict(float)
    unassigned_recorded = 0.0
    for r in readings:
        if r.appliance_id:
            recorded_by_app[r.appliance_id] += r.consumption_kwh
        else:
            unassigned_recorded += r.consumption_kwh

    items: list[ApplianceBreakdownItem] = []
    for a in appliances:
        est_kwh = calculate_appliance_monthly_kwh(
            a.rated_power_watts,
            a.estimated_hours_per_day,
            a.estimated_days_per_month,
            a.is_enabled,
        )
        rec_kwh = round(recorded_by_app.get(a.id, 0.0), 2)
        items.append(
            ApplianceBreakdownItem(
                appliance_id=a.id,
                appliance_name=a.appliance_name,
                appliance_type=a.appliance_type,
                estimated_kwh=est_kwh,
                recorded_kwh=rec_kwh,
                share_percent=0.0,
                data_source="manual_and_estimated" if rec_kwh > 0 else "appliance_estimate",
            )
        )

    if unassigned_recorded > 0:
        items.append(
            ApplianceBreakdownItem(
                appliance_id=None,
                appliance_name="General / Meter Readings",
                appliance_type="Other",
                estimated_kwh=0.0,
                recorded_kwh=round(unassigned_recorded, 2),
                share_percent=0.0,
                data_source="manual_entry",
            )
        )

    total_weight = sum((item.recorded_kwh if item.recorded_kwh > 0 else item.estimated_kwh) for item in items)
    for item in items:
        val = item.recorded_kwh if item.recorded_kwh > 0 else item.estimated_kwh
        item.share_percent = round((val / total_weight) * 100, 1) if total_weight > 0 else 0.0

    items.sort(
        key=lambda x: (x.recorded_kwh if x.recorded_kwh > 0 else x.estimated_kwh),
        reverse=True,
    )
    return items


def build_room_breakdown(
    rooms: list[Room],
    appliances: list[Appliance],
    readings: list[EnergyReading],
    rate_per_unit: float,
) -> list[RoomBreakdownItem]:
    apps_by_room: dict[str, list[Appliance]] = defaultdict(list)
    for a in appliances:
        apps_by_room[a.room_id].append(a)

    rec_by_room: dict[str, float] = defaultdict(float)
    for r in readings:
        if r.room_id:
            rec_by_room[r.room_id] += r.consumption_kwh

    breakdown: list[RoomBreakdownItem] = []
    for room in rooms:
        room_apps = apps_by_room.get(room.id, [])
        est_kwh = round(
            sum(
                calculate_appliance_monthly_kwh(
                    a.rated_power_watts,
                    a.estimated_hours_per_day,
                    a.estimated_days_per_month,
                    a.is_enabled,
                )
                for a in room_apps
            ),
            2,
        )
        rec_kwh = round(rec_by_room.get(room.id, 0.0), 2)
        effective = rec_kwh if rec_kwh > 0 else est_kwh
        breakdown.append(
            RoomBreakdownItem(
                room_id=room.id,
                room_name=room.room_name,
                room_type=room.room_type,
                appliance_count=len(room_apps),
                estimated_kwh=est_kwh,
                recorded_kwh=rec_kwh,
                estimated_cost_inr=round(effective * rate_per_unit, 2),
                data_source="manual_and_estimated" if rec_kwh > 0 else "appliance_estimate",
            )
        )
    return breakdown


def build_consumption_trend(
    db: Session,
    user_id: str,
    rate_per_unit: float,
    period: str = "daily",
    start_date: date | None = None,
    end_date: date | None = None,
) -> list[ConsumptionTrendPoint]:
    if period == "monthly":
        bills = (
            db.query(MonthlyBill)
            .filter(MonthlyBill.user_id == user_id)
            .order_by(MonthlyBill.billing_month.asc())
            .all()
        )
        if bills:
            return [
                ConsumptionTrendPoint(
                    label=b.billing_month,
                    period_key=b.billing_month,
                    consumption_kwh=round(b.units_consumed, 2),
                    estimated_cost_inr=round(b.actual_bill_amount, 2),
                    data_source="monthly_bill_record",
                )
                for b in bills
            ]

    readings_query = db.query(EnergyReading).filter(EnergyReading.user_id == user_id)
    if start_date is not None:
        readings_query = readings_query.filter(EnergyReading.reading_date >= start_date)
    if end_date is not None:
        readings_query = readings_query.filter(EnergyReading.reading_date <= end_date)
    readings = readings_query.order_by(EnergyReading.reading_date.asc()).all()

    if not readings:
        return []

    if period == "monthly":
        by_month: dict[str, tuple[float, set[str]]] = {}
        for r in readings:
            m_key = r.reading_date.strftime("%Y-%m")
            prev_val, srcs = by_month.get(m_key, (0.0, set()))
            srcs.add(r.source)
            by_month[m_key] = (prev_val + r.consumption_kwh, srcs)

        return [
            ConsumptionTrendPoint(
                label=k,
                period_key=k,
                consumption_kwh=round(val, 2),
                estimated_cost_inr=round(val * rate_per_unit, 2),
                data_source=",".join(sorted(srcs)),
            )
            for k, (val, srcs) in sorted(by_month.items())
        ]

    # Daily aggregation
    by_day: dict[date, tuple[float, set[str]]] = {}
    for r in readings:
        prev_val, srcs = by_day.get(r.reading_date, (0.0, set()))
        srcs.add(r.source)
        by_day[r.reading_date] = (prev_val + r.consumption_kwh, srcs)

    return [
        ConsumptionTrendPoint(
            label=d.strftime("%d %b"),
            period_key=d.isoformat(),
            consumption_kwh=round(val, 2),
            estimated_cost_inr=round(val * rate_per_unit, 2),
            data_source=",".join(sorted(srcs)),
        )
        for d, (val, srcs) in sorted(by_day.items())
    ]
