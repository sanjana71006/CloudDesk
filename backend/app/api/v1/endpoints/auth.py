from typing import Any

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_client_ip, get_current_active_user, get_db
from app.models.user import User
from app.schemas.token import LoginRequest, Token
from app.schemas.user import UserCreate, UserOut, UserPasswordUpdate, UserUpdate
from app.services.audit_service import log_audit_event
from app.services.auth_service import AuthService
from app.services.user_service import UserService

router = APIRouter()


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(
    user_in: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
) -> Any:
    """Register a new user account."""
    user = AuthService.register(db, user_in)
    log_audit_event(
        db=db,
        user_id=user.id,
        action="USER_REGISTER",
        resource_type="USER",
        resource_id=str(user.id),
        details={"email": user.email, "full_name": user.full_name},
        ip_address=get_client_ip(request),
    )
    return user


@router.post("/login", response_model=Token)
def login(
    login_data: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> Any:
    """Authenticate with email and password to receive a JWT access token."""
    ip = get_client_ip(request)
    try:
        user = AuthService.authenticate(db, email=login_data.email, password=login_data.password)
        log_audit_event(
            db=db,
            user_id=user.id,
            action="LOGIN_SUCCESS",
            resource_type="AUTH",
            resource_id=str(user.id),
            details={"email": user.email},
            ip_address=ip,
        )
        return AuthService.generate_auth_token(user)
    except Exception as e:
        log_audit_event(
            db=db,
            user_id=None,
            action="LOGIN_FAILURE",
            resource_type="AUTH",
            resource_id=login_data.email,
            details={"attempted_email": login_data.email, "reason": str(e)},
            ip_address=ip,
        )
        raise e


@router.post("/logout", status_code=status.HTTP_200_OK)
def logout(
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Log out current user and record audit event."""
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="LOGOUT",
        resource_type="AUTH",
        resource_id=str(current_user.id),
        details={"email": current_user.email},
        ip_address=get_client_ip(request),
    )
    return {"message": "Successfully logged out"}


@router.get("/me", response_model=UserOut)
def get_me(
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """Get profile information for the authenticated user."""
    return current_user


@router.put("/profile", response_model=UserOut)
def update_profile(
    user_in: UserUpdate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Update profile information of the authenticated user."""
    updated = UserService.update_user(db, current_user, user_in)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="USER_PROFILE_UPDATE",
        resource_type="USER",
        resource_id=str(current_user.id),
        details={"updated_fields": user_in.model_dump(exclude_unset=True)},
        ip_address=get_client_ip(request),
    )
    return updated


@router.put("/password", status_code=status.HTTP_200_OK)
def update_password(
    password_in: UserPasswordUpdate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Change the authenticated user's password."""
    UserService.update_password(db, current_user, password_in)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="PASSWORD_CHANGE",
        resource_type="USER",
        resource_id=str(current_user.id),
        details={"message": "Password changed successfully"},
        ip_address=get_client_ip(request),
    )
    return {"message": "Password updated successfully"}
