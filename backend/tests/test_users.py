from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.user import User


def test_admin_list_users(client: TestClient, admin_headers: dict, normal_user: User):
    response = client.get("/api/v1/users/", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert data["total"] >= 2


def test_user_cannot_list_users(client: TestClient, user_headers: dict):
    response = client.get("/api/v1/users/", headers=user_headers)
    assert response.status_code == 403


def test_admin_deactivate_activate_user(
    client: TestClient, admin_headers: dict, normal_user: User, db: Session
):
    # Deactivate
    response = client.put(
        f"/api/v1/users/{normal_user.id}/status",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert response.status_code == 200
    assert response.json()["is_active"] is False

    # Reactivate
    response = client.put(
        f"/api/v1/users/{normal_user.id}/status",
        headers=admin_headers,
        json={"is_active": True},
    )
    assert response.status_code == 200
    assert response.json()["is_active"] is True


def test_admin_cannot_deactivate_self(client: TestClient, admin_headers: dict, admin_user: User):
    response = client.put(
        f"/api/v1/users/{admin_user.id}/status",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert response.status_code == 403


def test_admin_change_role(client: TestClient, admin_headers: dict, normal_user: User):
    response = client.put(
        f"/api/v1/users/{normal_user.id}/role",
        headers=admin_headers,
        json={"role": "ADMIN"},
    )
    assert response.status_code == 200
    assert response.json()["role"] == "ADMIN"
