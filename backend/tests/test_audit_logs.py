from fastapi.testclient import TestClient
from sqlalchemy.orm import Session


def test_audit_log_created_on_actions(
    client: TestClient,
    admin_headers: dict,
    db: Session,
):
    # Perform an action: Create a user through admin endpoint
    res = client.post(
        "/api/v1/users/",
        headers=admin_headers,
        json={
            "email": "audit_test_user@clouddesk.dev",
            "password": "Password123!",
            "full_name": "Audit Test Subject",
            "role": "USER",
        },
    )
    assert res.status_code == 201

    # Query audit logs via Admin
    res_logs = client.get("/api/v1/audit-logs/", headers=admin_headers)
    assert res_logs.status_code == 200
    data = res_logs.json()
    assert data["total"] > 0

    actions = [item["action"] for item in data["items"]]
    assert "ADMIN_CREATE_USER" in actions


def test_user_cannot_access_audit_logs(client: TestClient, user_headers: dict):
    response = client.get("/api/v1/audit-logs/", headers=user_headers)
    assert response.status_code == 403
