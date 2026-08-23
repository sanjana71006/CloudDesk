from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_admin_user, get_db
from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.audit_log import AuditLogOut

router = APIRouter()


@router.get("/", response_model=dict)
def list_audit_logs(
    action: Optional[str] = Query(None),
    resource_type: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
) -> Any:
    """Admin: View system audit trail with filtering and pagination."""
    query = select(AuditLog).options(selectinload(AuditLog.user))

    if action:
        query = query.where(AuditLog.action.ilike(f"%{action.strip()}%"))
    if resource_type:
        query = query.where(AuditLog.resource_type == resource_type)
    if user_id is not None:
        query = query.where(AuditLog.user_id == user_id)
    if start_date:
        query = query.where(AuditLog.created_at >= start_date)
    if end_date:
        query = query.where(AuditLog.created_at <= end_date)

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    logs = list(
        db.scalars(
            query.order_by(AuditLog.id.desc()).offset((page - 1) * page_size).limit(page_size)
        ).all()
    )

    results = []
    for log_item in logs:
        results.append(
            AuditLogOut(
                id=log_item.id,
                user_id=log_item.user_id,
                action=log_item.action,
                resource_type=log_item.resource_type,
                resource_id=log_item.resource_id,
                details=log_item.details,
                ip_address=log_item.ip_address,
                created_at=log_item.created_at,
                user_email=log_item.user.email if log_item.user else None,
                user_full_name=log_item.user.full_name if log_item.user else None,
            )
        )

    return {
        "items": results,
        "total": total,
        "page": page,
        "page_size": page_size,
    }
