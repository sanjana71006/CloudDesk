from typing import Optional

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.exceptions import CredentialsException, ForbiddenException, InactiveUserException
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.user import User, UserRole
from app.services.user_service import UserService

security = HTTPBearer(auto_error=False)


def get_client_ip(request: Request) -> Optional[str]:
    """Retrieve client IP address considering proxy headers."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else None


def get_current_user(
    db: Session = Depends(get_db),
    cred: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> User:
    """Dependency to extract and validate the JWT token, returning the current user."""
    if not cred or not cred.credentials:
        raise CredentialsException(detail="Not authenticated. Bearer token missing.")

    payload = decode_access_token(cred.credentials)
    if not payload:
        raise CredentialsException(detail="Invalid or expired token.")

    user_id_str = payload.get("sub")
    if not user_id_str:
        raise CredentialsException(detail="Token payload missing subject.")

    try:
        user_id = int(user_id_str)
    except (ValueError, TypeError):
        raise CredentialsException(detail="Malformed subject in token.")

    user = UserService.get_by_id(db, user_id=user_id)
    if not user:
        raise CredentialsException(detail="User no longer exists.")

    return user


def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """Dependency verifying that the current user is active."""
    if not current_user.is_active:
        raise InactiveUserException(detail="User account is deactivated.")
    return current_user


def get_current_admin_user(
    current_user: User = Depends(get_current_active_user),
) -> User:
    """Dependency verifying that the current user has the ADMIN role."""
    if current_user.role != UserRole.ADMIN:
        raise ForbiddenException(detail="Administrator privileges required.")
    return current_user
