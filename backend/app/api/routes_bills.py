from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db_session
from app.core.security import AuthenticatedUser
from app.models.entities import MonthlyBill
from app.schemas.energy import MonthlyBillCreate, MonthlyBillOut
from app.services.calculations import ensure_profile

router = APIRouter(prefix="/api/bills", tags=["Bill History"])


def _attach_usage_changes(bills: list[MonthlyBill]) -> list[MonthlyBillOut]:
    # Bills sorted ascending by billing_month to compute month-over-month delta cleanly
    asc = sorted(bills, key=lambda b: b.billing_month)
    change_by_id: dict[str, float | None] = {}
    for idx, b in enumerate(asc):
        if idx > 0 and asc[idx - 1].units_consumed > 0:
            prev_units = asc[idx - 1].units_consumed
            change_by_id[b.id] = round(((b.units_consumed - prev_units) / prev_units) * 100, 2)
        else:
            change_by_id[b.id] = None

    desc = sorted(bills, key=lambda b: b.billing_month, reverse=True)
    return [
        MonthlyBillOut(
            id=b.id,
            billing_month=b.billing_month,
            units_consumed=b.units_consumed,
            actual_bill_amount=b.actual_bill_amount,
            notes=b.notes,
            usage_change_percent=change_by_id.get(b.id),
            created_at=b.created_at,
        )
        for b in desc
    ]


@router.get("", response_model=list[MonthlyBillOut])
def list_bills(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    bills = (
        db.query(MonthlyBill)
        .filter(MonthlyBill.user_id == current_user.user_id)
        .order_by(MonthlyBill.billing_month.desc())
        .all()
    )
    return _attach_usage_changes(bills)


@router.post("", response_model=MonthlyBillOut, status_code=status.HTTP_201_CREATED)
def create_bill(
    payload: MonthlyBillCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    ensure_profile(db, current_user)
    existing = (
        db.query(MonthlyBill)
        .filter(
            MonthlyBill.user_id == current_user.user_id,
            MonthlyBill.billing_month == payload.billing_month,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A bill record for {payload.billing_month} already exists. Delete it first to replace it.",
        )

    bill = MonthlyBill(
        user_id=current_user.user_id,
        billing_month=payload.billing_month,
        units_consumed=round(payload.units_consumed, 2),
        actual_bill_amount=round(payload.actual_bill_amount, 2),
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(bill)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A bill record for {payload.billing_month} already exists.",
        ) from exc

    all_bills = (
        db.query(MonthlyBill)
        .filter(MonthlyBill.user_id == current_user.user_id)
        .all()
    )
    for out in _attach_usage_changes(all_bills):
        if out.id == bill.id:
            return out
    return MonthlyBillOut(
        id=bill.id,
        billing_month=bill.billing_month,
        units_consumed=bill.units_consumed,
        actual_bill_amount=bill.actual_bill_amount,
        notes=bill.notes,
        usage_change_percent=None,
        created_at=bill.created_at,
    )


@router.get("/{bill_id}", response_model=MonthlyBillOut)
def get_bill(
    bill_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    all_bills = (
        db.query(MonthlyBill)
        .filter(MonthlyBill.user_id == current_user.user_id)
        .all()
    )
    target_id = str(bill_id)
    for out in _attach_usage_changes(all_bills):
        if out.id == target_id:
            return out
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill record not found.")


@router.delete("/{bill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bill(
    bill_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    bill = (
        db.query(MonthlyBill)
        .filter(MonthlyBill.id == str(bill_id), MonthlyBill.user_id == current_user.user_id)
        .first()
    )
    if not bill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill record not found.")
    db.delete(bill)
    db.commit()
