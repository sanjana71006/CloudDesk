from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin_user, get_db
from app.models.user import User
from app.schemas.stats import SystemStatsOut
from app.services.stats_service import StatsService

router = APIRouter()


@router.get("/overview", response_model=SystemStatsOut)
def get_system_overview(
    current_admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
) -> Any:
    """Admin: Retrieve platform overview statistics and system metrics."""
    return StatsService.get_overview_stats(db)
