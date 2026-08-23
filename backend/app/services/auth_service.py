from sqlalchemy.orm import Session

from app.core.exceptions import CredentialsException, InactiveUserException
from app.core.security import create_access_token, verify_password
from app.models.user import User, UserRole
from app.schemas.token import Token
from app.schemas.user import UserCreate
from app.services.user_service import UserService


class AuthService:
    @staticmethod
    def authenticate(db: Session, email: str, password: str) -> User:
        user = UserService.get_by_email(db, email)
        if not user or not verify_password(password, user.hashed_password):
            raise CredentialsException(detail="Incorrect email or password.")
        if not user.is_active:
            raise InactiveUserException(
                detail="Your account has been deactivated. Please contact an administrator."
            )
        return user

    @staticmethod
    def register(db: Session, user_in: UserCreate) -> User:
        # Prevent regular registration from self-assigning ADMIN role
        user_in.role = UserRole.USER
        return UserService.create_user(db, user_in)

    @staticmethod
    def generate_auth_token(user: User) -> Token:
        token = create_access_token(
            subject=user.id, extra_claims={"role": user.role.value, "email": user.email}
        )
        return Token(
            access_token=token,
            token_type="bearer",
            user={
                "id": user.id,
                "email": user.email,
                "full_name": user.full_name,
                "role": user.role.value,
                "is_active": user.is_active,
            },
        )
