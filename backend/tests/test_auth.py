from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.user import User


def test_register_success(client: TestClient, db: Session):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "newuser@clouddesk.dev",
            "password": "StrongPass123!",
            "full_name": "New Developer",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@clouddesk.dev"
    assert data["full_name"] == "New Developer"
    assert data["role"] == "USER"
    assert data["is_active"] is True
    assert "password" not in data
    assert "hashed_password" not in data


def test_register_duplicate_email(client: TestClient, normal_user: User):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": normal_user.email,
            "password": "StrongPass123!",
            "full_name": "Duplicate User",
        },
    )
    assert response.status_code == 400
    assert "already exists" in response.json()["detail"]


def test_register_weak_password(client: TestClient):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "weak@clouddesk.dev",
            "password": "weak",
            "full_name": "Weak Password User",
        },
    )
    assert response.status_code == 422


def test_login_success(client: TestClient, normal_user: User):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "user_test@clouddesk.dev", "password": "UserPass123!"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "user_test@clouddesk.dev"


def test_login_invalid_password(client: TestClient, normal_user: User):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "user_test@clouddesk.dev", "password": "WrongPassword123!"},
    )
    assert response.status_code == 401


def test_login_inactive_user(client: TestClient, db: Session, normal_user: User):
    normal_user.is_active = False
    db.commit()

    response = client.post(
        "/api/v1/auth/login",
        json={"email": normal_user.email, "password": "UserPass123!"},
    )
    assert response.status_code == 403
    assert "deactivated" in response.json()["detail"]


def test_get_me_authenticated(client: TestClient, user_headers: dict):
    response = client.get("/api/v1/auth/me", headers=user_headers)
    assert response.status_code == 200
    assert response.json()["email"] == "user_test@clouddesk.dev"


def test_get_me_unauthorized(client: TestClient):
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
