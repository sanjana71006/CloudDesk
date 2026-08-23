from typing import List, Optional

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestException
from app.core.security import get_password_hash, verify_password
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserPasswordUpdate, UserUpdate


class UserService:
    @staticmethod
    def get_by_id(db: Session, user_id: int) -> Optional[User]:
        return db.scalar(select(User).where(User.id == user_id))

    @staticmethod
    def get_by_email(db: Session, email: str) -> Optional[User]:
        return db.scalar(select(User).where(func.lower(User.email) == email.lower().strip()))

    @staticmethod
    def get_users(
        db: Session,
        skip: int = 0,
        limit: int = 50,
        search: Optional[str] = None,
        role: Optional[UserRole] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[List[User], int]:
        query = select(User)

        if search:
            search_filter = f"%{search.strip()}%"
            query = query.where(
                or_(User.full_name.ilike(search_filter), User.email.ilike(search_filter))
            )
        if role:
            query = query.where(User.role == role)
        if is_active is not None:
            query = query.where(User.is_active == is_active)

        total = db.scalar(select(func.count()).select_from(query.subquery()))
        users = list(db.scalars(query.order_by(User.id.desc()).offset(skip).limit(limit)).all())
        return users, total or 0

    @staticmethod
    def create_user(db: Session, user_in: UserCreate) -> User:
        existing = UserService.get_by_email(db, user_in.email)
        if existing:
            raise BadRequestException(detail="A user with this email address already exists.")

        user = User(
            email=user_in.email.lower().strip(),
            hashed_password=get_password_hash(user_in.password),
            full_name=user_in.full_name.strip(),
            role=user_in.role,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def update_user(db: Session, user: User, user_in: UserUpdate) -> User:
        if user_in.email and user_in.email.lower().strip() != user.email.lower():
            existing = UserService.get_by_email(db, user_in.email)
            if existing and existing.id != user.id:
                raise BadRequestException(detail="Email is already in use by another account.")
            user.email = user_in.email.lower().strip()

        if user_in.full_name:
            user.full_name = user_in.full_name.strip()

        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def update_password(db: Session, user: User, password_in: UserPasswordUpdate) -> User:
        if not verify_password(password_in.current_password, user.hashed_password):
            raise BadRequestException(detail="Incorrect current password.")

        user.hashed_password = get_password_hash(password_in.new_password)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def set_status(db: Session, user: User, is_active: bool) -> User:
        user.is_active = is_active
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def set_role(db: Session, user: User, role: UserRole) -> User:
        user.role = role
        db.commit()
        db.refresh(user)
        return user
