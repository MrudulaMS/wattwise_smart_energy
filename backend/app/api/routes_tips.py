from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db_session
from app.core.security import AuthenticatedUser
from app.schemas.energy import RecommendationOut
from app.services.calculations import ensure_profile
from app.services.recommendations import generate_rule_based_recommendations

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])


@router.get("", response_model=list[RecommendationOut])
def list_recommendations(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db_session),
):
    profile = ensure_profile(db, current_user)
    return generate_rule_based_recommendations(
        db=db,
        user_id=current_user.user_id,
        rate_per_unit=profile.default_rate_per_unit,
    )
