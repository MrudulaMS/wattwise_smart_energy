from app.schemas.energy import BillPredictRequest, BillPredictResponse


def compute_bill_prediction(payload: BillPredictRequest) -> BillPredictResponse:
    """
    Calculate an estimated electricity bill based strictly on the caller's
    unit consumption, billing days, unit rate, and optional fixed charge.
    """
    estimated_energy_charge = round(payload.monthly_units * payload.rate_per_unit, 2)
    estimated_total_bill = round(estimated_energy_charge + payload.fixed_charge, 2)
    daily_average_units = round(payload.monthly_units / payload.billing_days, 3)
    daily_average_cost = round(estimated_total_bill / payload.billing_days, 2)

    usage_change_percent: float | None = None
    if payload.previous_month_units is not None and payload.previous_month_units > 0:
        usage_change_percent = round(
            ((payload.monthly_units - payload.previous_month_units) / payload.previous_month_units)
            * 100,
            2,
        )

    tips: list[str] = []
    projected_30_day = daily_average_units * 30.0

    if projected_30_day == 0:
        tips.append(
            "Zero consumption entered. Verify meter readings or add active appliances to track usage."
        )
    elif projected_30_day > 350:
        tips.append(
            "Projected monthly usage exceeds 350 kWh. Raising AC setpoints to 24–25°C during evening hours can reduce cooling energy."
        )
    else:
        tips.append(
            "Projected consumption is moderate. Continue running heavy loads such as laundry outside peak evening hours."
        )

    if usage_change_percent is not None:
        if usage_change_percent > 5:
            tips.append(
                f"Usage is {usage_change_percent:.1f}% higher than the previous month ({payload.previous_month_units} kWh). Review cooling runtimes and standby appliances."
            )
        elif usage_change_percent < -5:
            tips.append(
                f"Usage dropped {abs(usage_change_percent):.1f}% compared with the previous month ({payload.previous_month_units} kWh)."
            )
        else:
            tips.append(
                "Consumption is closely aligned with your previous month's recorded units."
            )
    else:
        tips.append(
            "Enter previous month units to compare month-over-month consumption changes."
        )

    tips.append(
        "Switch off entertainment devices and chargers at the socket overnight to avoid standby power draw."
    )

    return BillPredictResponse(
        monthly_units=round(payload.monthly_units, 2),
        billing_days=payload.billing_days,
        rate_per_unit=round(payload.rate_per_unit, 2),
        fixed_charge=round(payload.fixed_charge, 2),
        previous_month_units=payload.previous_month_units,
        estimated_energy_charge=estimated_energy_charge,
        estimated_total_bill=estimated_total_bill,
        daily_average_units=daily_average_units,
        daily_average_cost=daily_average_cost,
        usage_change_percent=usage_change_percent,
        tips=tips,
    )
