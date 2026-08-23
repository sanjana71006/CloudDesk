from typing import Any, List, Optional

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_client_ip, get_current_active_user, get_current_admin_user, get_db
from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserOut, UserRoleUpdate, UserStatusUpdate
from app.services.audit_service import log_audit_event
from app.services.user_service import UserService

router = APIRouter()


@router.get("/", response_model=dict)
def get_users(
    search: Optional[str] = Query(None),
    role: Optional[UserRole] = Query(None),
    is_active: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
) -> Any:
    """Admin: List all users with filtering and pagination."""
    skip = (page - 1) * page_size
    users, total = UserService.get_users(
        db,
        skip=skip,
        limit=page_size,
        search=search,
        role=role,
        is_active=is_active,
    )
    return {
        "items": [UserOut.model_validate(u) for u in users],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/all-members", response_model=List[UserOut])
def get_all_active_members(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """List active users for member selection when adding project members or assigning tasks."""
    users, _ = UserService.get_users(db, skip=0, limit=200, is_active=True)
    return [UserOut.model_validate(u) for u in users]


@router.post("/", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user_by_admin(
    user_in: UserCreate,
    request: Request,
    current_admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
) -> Any:
    """Admin: Create a new user with specific role."""
    user = UserService.create_user(db, user_in)
    log_audit_event(
        db=db,
        user_id=current_admin.id,
        action="ADMIN_CREATE_USER",
        resource_type="USER",
        resource_id=str(user.id),
        details={"created_user_email": user.email, "role": user.role.value},
        ip_address=get_client_ip(request),
    )
    return user


@router.get("/{user_id}", response_model=UserOut)
def get_user_by_id(
    user_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Get user details by ID."""
    if current_user.role != UserRole.ADMIN and current_user.id != user_id:
        raise ForbiddenException(
            detail="You do not have permission to view other users' detailed profile"
        )

    user = UserService.get_by_id(db, user_id)
    if not user:
        raise NotFoundException(detail="User not found")
    return user


@router.put("/{user_id}/status", response_model=UserOut)
def update_user_status(
    user_id: int,
    status_in: UserStatusUpdate,
    request: Request,
    current_admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
) -> Any:
    """Admin: Activate or deactivate a user account."""
    if user_id == current_admin.id:
        raise ForbiddenException(detail="Administrators cannot modify their own active status")

    user = UserService.get_by_id(db, user_id)
    if not user:
        raise NotFoundException(detail="User not found")

    updated = UserService.set_status(db, user, status_in.is_active)
    action_str = "USER_ACTIVATE" if status_in.is_active else "USER_DEACTIVATE"
    log_audit_event(
        db=db,
        user_id=current_admin.id,
        action=action_str,
        resource_type="USER",
        resource_id=str(user.id),
        details={"target_email": user.email, "is_active": status_in.is_active},
        ip_address=get_client_ip(request),
    )
    return updated


@router.put("/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: int,
    role_in: UserRoleUpdate,
    request: Request,
    current_admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
) -> Any:
    """Admin: Update user role (USER or ADMIN)."""
    if user_id == current_admin.id:
        raise ForbiddenException(detail="Administrators cannot modify their own role")

    user = UserService.get_by_id(db, user_id)
    if not user:
        raise NotFoundException(detail="User not found")

    updated = UserService.set_role(db, user, role_in.role)
    log_audit_event(
        db=db,
        user_id=current_admin.id,
        action="USER_ROLE_CHANGE",
        resource_type="USER",
        resource_id=str(user.id),
        details={"target_email": user.email, "new_role": role_in.role.value},
        ip_address=get_client_ip(request),
    )
    return updated
