from sqlalchemy.orm import Session

from app.models.entities import Appliance, EnergyReading, MonthlyBill, Room
from app.schemas.energy import RecommendationOut
from app.services.calculations import calculate_appliance_monthly_kwh


def generate_rule_based_recommendations(
    db: Session,
    user_id: str,
    rate_per_unit: float,
) -> list[RecommendationOut]:
    """
    Generate transparent, rule-based energy-saving recommendations strictly from
    the user's stored appliances, rooms, readings, and billing history.
    """
    appliances = db.query(Appliance).filter(Appliance.user_id == user_id).all()
    rooms = db.query(Room).filter(Room.user_id == user_id).all()
    readings = db.query(EnergyReading).filter(EnergyReading.user_id == user_id).all()
    bills = (
        db.query(MonthlyBill)
        .filter(MonthlyBill.user_id == user_id)
        .order_by(MonthlyBill.billing_month.desc())
        .limit(2)
        .all()
    )

    tips: list[RecommendationOut] = []
    enabled_appliances = [a for a in appliances if a.is_enabled]
    total_est_kwh = sum(
        calculate_appliance_monthly_kwh(
            a.rated_power_watts,
            a.estimated_hours_per_day,
            a.estimated_days_per_month,
            a.is_enabled,
        )
        for a in appliances
    )
    total_recorded_kwh = sum(r.consumption_kwh for r in readings)

    # 1. Cooling / AC rule
    ac_apps = [a for a in enabled_appliances if a.appliance_type == "AC"]
    if ac_apps:
        longest_ac = max(ac_apps, key=lambda a: a.estimated_hours_per_day)
        ac_kwh = calculate_appliance_monthly_kwh(
            longest_ac.rated_power_watts,
            longest_ac.estimated_hours_per_day,
            longest_ac.estimated_days_per_month,
            True,
        )
        if longest_ac.estimated_hours_per_day >= 5:
            savings = max(80, round(ac_kwh * 0.15 * rate_per_unit))
            tips.append(
                RecommendationOut(
                    id="rule-ac-hours",
                    title=f"Reduce {longest_ac.appliance_name} runtime during peak hours",
                    description=(
                        f"{longest_ac.appliance_name} is estimated at {longest_ac.estimated_hours_per_day:.1f} hrs/day "
                        f"({ac_kwh} kWh/month). Trimming 1 hour/day or raising setpoint by 1–2°C can reduce cooling load."
                    ),
                    category="Cooling",
                    impact="High Impact",
                    estimated_savings_inr=savings,
                    based_on="appliance_schedule",
                )
            )

    # 2. High wattage appliance rule
    if enabled_appliances:
        highest = max(
            enabled_appliances,
            key=lambda a: calculate_appliance_monthly_kwh(
                a.rated_power_watts,
                a.estimated_hours_per_day,
                a.estimated_days_per_month,
                True,
            ),
        )
        highest_kwh = calculate_appliance_monthly_kwh(
            highest.rated_power_watts,
            highest.estimated_hours_per_day,
            highest.estimated_days_per_month,
            True,
        )
        if highest_kwh >= 40:
            tips.append(
                RecommendationOut(
                    id="rule-top-appliance",
                    title=f"Review high-consumption appliance: {highest.appliance_name}",
                    description=(
                        f"{highest.appliance_name} ({int(highest.rated_power_watts)} W) accounts for {highest_kwh} kWh/month "
                        "of your estimated load. Inspect filters, thermostat settings, or schedule usage in off-peak hours."
                    ),
                    category="Monitoring",
                    impact="High Impact",
                    estimated_savings_inr=max(50, round(highest_kwh * 0.1 * rate_per_unit)),
                    based_on="appliance_wattage",
                )
            )

    # 3. Standby / Television / Entertainment rule
    standby_candidates = [
        a for a in enabled_appliances if a.appliance_type in ("Television", "Other")
    ]
    if standby_candidates:
        tips.append(
            RecommendationOut(
                id="rule-standby-load",
                title="Avoid unnecessary standby consumption",
                description=(
                    f"You have {len(standby_candidates)} entertainment/auxiliary device(s) enabled. "
                    "Turning off sockets overnight prevents phantom standby draw."
                ),
                category="Standby",
                impact="Quick Win",
                estimated_savings_inr=round(12 * rate_per_unit),
                based_on="appliance_inventory",
            )
        )

    # 4. Lighting rule
    lights = [a for a in enabled_appliances if a.appliance_type == "Lights"]
    if lights and any(l.rated_power_watts > 30 or l.estimated_hours_per_day >= 6 for l in lights):
        tips.append(
            RecommendationOut(
                id="rule-lighting-efficiency",
                title="Consider efficient LED lighting & task dimming",
                description=(
                    "Your lighting circuits run extended daily hours or higher wattage. "
                    "Using 9W–12W LED bulbs and switching off unoccupied room lights cuts lighting waste."
                ),
                category="Lighting",
                impact="Quick Win",
                estimated_savings_inr=round(15 * rate_per_unit),
                based_on="lighting_usage",
            )
        )

    # 5. Monthly billing trend comparison rule
    if len(bills) >= 2 and bills[1].units_consumed > 0:
        latest, prev = bills[0], bills[1]
        diff_pct = ((latest.units_consumed - prev.units_consumed) / prev.units_consumed) * 100
        if diff_pct > 5:
            tips.append(
                RecommendationOut(
                    id="rule-bill-trend-up",
                    title="Compare usage with previous recorded periods",
                    description=(
                        f"Your {latest.billing_month} bill ({latest.units_consumed} kWh) rose {diff_pct:.1f}% "
                        f"compared to {prev.billing_month} ({prev.units_consumed} kWh). Check seasonal cooling or new appliances."
                    ),
                    category="Trends",
                    impact="Medium Impact",
                    estimated_savings_inr=round((latest.units_consumed - prev.units_consumed) * 0.3 * rate_per_unit),
                    based_on="monthly_bill_history",
                )
            )
        else:
            tips.append(
                RecommendationOut(
                    id="rule-bill-trend-steady",
                    title="Your recorded monthly consumption is steady",
                    description=(
                        f"{latest.billing_month} ({latest.units_consumed} kWh) stayed within healthy range of "
                        f"{prev.billing_month} ({prev.units_consumed} kWh)."
                    ),
                    category="Trends",
                    impact="Quick Win",
                    estimated_savings_inr=None,
                    based_on="monthly_bill_history",
                )
            )

    # 6. Room pattern rule
    if len(rooms) >= 2 and appliances:
        room_totals: list[tuple[str, float]] = []
        for room in rooms:
            rkwh = sum(
                calculate_appliance_monthly_kwh(
                    a.rated_power_watts,
                    a.estimated_hours_per_day,
                    a.estimated_days_per_month,
                    a.is_enabled,
                )
                for a in appliances
                if a.room_id == room.id
            )
            room_totals.append((room.room_name, rkwh))
        top_room, top_kwh = max(room_totals, key=lambda x: x[1])
        if top_kwh > 0:
            tips.append(
                RecommendationOut(
                    id="rule-top-room",
                    title=f"Monitor {top_room} — your highest-load zone",
                    description=(
                        f"{top_room} currently accounts for {round(top_kwh, 1)} kWh/month across its configured appliances."
                    ),
                    category="Monitoring",
                    impact="Medium Impact",
                    estimated_savings_inr=None,
                    based_on="room_breakdown",
                )
            )

    # 7. Onboarding / Empty data guidance
    if not tips:
        if total_est_kwh == 0 and total_recorded_kwh == 0:
            tips.append(
                RecommendationOut(
                    id="rule-add-data",
                    title="Add rooms, appliances, or meter readings for tailored insights",
                    description=(
                        "Once you record your appliances (watts & daily hours) or monthly bills, "
                        "WattWise will generate rule-based recommendations tailored to your actual household."
                    ),
                    category="Monitoring",
                    impact="Quick Win",
                    estimated_savings_inr=None,
                    based_on="onboarding_state",
                )
            )
        else:
            tips.append(
                RecommendationOut(
                    id="rule-general-monitoring",
                    title="Record regular meter readings to spot consumption spikes",
                    description=(
                        "Logging weekly kWh readings alongside your appliances helps identify unexpected load changes early."
                    ),
                    category="Monitoring",
                    impact="Quick Win",
                    estimated_savings_inr=None,
                    based_on="consumption_summary",
                )
            )

    return tips
