from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db_session
from app.core.security import AuthenticatedUser
from app.models.entities import BillPrediction
from app.schemas.energy import BillPredictRequest, BillPredictResponse
from app.services.calculations import ensure_profile
from app.services.predictor import compute_bill_prediction

router = APIRouter(tags=["Bill Predictor"])


@router.post("/api/predict", response_model=BillPredictResponse)
def predict_bill(
    payload: BillPredictRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    ensure_profile(db, current_user)
    result = compute_bill_prediction(payload)

    record = BillPrediction(
        user_id=current_user.user_id,
        units_kwh=result.monthly_units,
        billing_days=result.billing_days,
        rate_per_unit=result.rate_per_unit,
        fixed_charge=result.fixed_charge,
        previous_month_units=result.previous_month_units,
        estimated_energy_charge=result.estimated_energy_charge,
        estimated_total_bill=result.estimated_total_bill,
        daily_average_units=result.daily_average_units,
        daily_average_cost=result.daily_average_cost,
        usage_change_percent=result.usage_change_percent,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    result.id = record.id
    result.created_at = record.created_at
    return result


@router.get("/api/predictions", response_model=list[BillPredictResponse])
def list_recent_predictions(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    rows = (
        db.query(BillPrediction)
        .filter(BillPrediction.user_id == current_user.user_id)
        .order_by(BillPrediction.created_at.desc())
        .limit(10)
        .all()
    )
    results: list[BillPredictResponse] = []
    for row in rows:
        req = BillPredictRequest(
            monthly_units=row.units_kwh,
            billing_days=row.billing_days,
            rate_per_unit=row.rate_per_unit,
            fixed_charge=row.fixed_charge,
            previous_month_units=row.previous_month_units,
        )
        computed = compute_bill_prediction(req)
        computed.id = row.id
        computed.created_at = row.created_at
        results.append(computed)
    return results
