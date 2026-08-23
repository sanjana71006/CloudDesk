import shutil
import tempfile
from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.core.security import create_access_token, get_password_hash
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.project import Project, ProjectStatus
from app.models.project_member import ProjectMember, ProjectMemberRole
from app.models.user import User, UserRole

# Test DB Engine
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="session", autouse=True)
def setup_test_upload_dir():
    temp_dir = tempfile.mkdtemp(prefix="clouddesk_test_uploads_")
    settings.UPLOAD_DIR = temp_dir
    yield temp_dir
    shutil.rmtree(temp_dir, ignore_errors=True)


@pytest.fixture(scope="function")
def db() -> Generator[Session, None, None]:
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db: Session) -> Generator[TestClient, None, None]:
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def admin_user(db: Session) -> User:
    user = User(
        email="admin_test@clouddesk.dev",
        hashed_password=get_password_hash("AdminPass123!"),
        full_name="Admin Tester",
        role=UserRole.ADMIN,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def normal_user(db: Session) -> User:
    user = User(
        email="user_test@clouddesk.dev",
        hashed_password=get_password_hash("UserPass123!"),
        full_name="Normal User",
        role=UserRole.USER,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def other_user(db: Session) -> User:
    user = User(
        email="other_test@clouddesk.dev",
        hashed_password=get_password_hash("OtherPass123!"),
        full_name="Other User",
        role=UserRole.USER,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def admin_headers(admin_user: User) -> dict:
    token = create_access_token(admin_user.id, extra_claims={"role": admin_user.role.value})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def user_headers(normal_user: User) -> dict:
    token = create_access_token(normal_user.id, extra_claims={"role": normal_user.role.value})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def other_user_headers(other_user: User) -> dict:
    token = create_access_token(other_user.id, extra_claims={"role": other_user.role.value})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def sample_project(db: Session, admin_user: User, normal_user: User) -> Project:
    proj = Project(
        title="Test Security Project",
        description="A sample test project for unit testing.",
        status=ProjectStatus.ACTIVE,
        created_by_id=admin_user.id,
    )
    db.add(proj)
    db.flush()
    db.add(
        ProjectMember(
            project_id=proj.id, user_id=admin_user.id, role_in_project=ProjectMemberRole.LEAD
        )
    )
    db.add(
        ProjectMember(
            project_id=proj.id, user_id=normal_user.id, role_in_project=ProjectMemberRole.MEMBER
        )
    )
    db.commit()
    db.refresh(proj)
    return proj
