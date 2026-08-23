from fastapi.testclient import TestClient

from app.models.project import Project
from app.models.user import User


def test_create_project_authenticated(client: TestClient, user_headers: dict):
    response = client.post(
        "/api/v1/projects/",
        headers=user_headers,
        json={
            "title": "Alpha Project",
            "description": "Building Alpha Module",
            "status": "ACTIVE",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Alpha Project"
    assert data["status"] == "ACTIVE"


def test_list_projects_rbacs(
    client: TestClient,
    admin_headers: dict,
    user_headers: dict,
    other_user_headers: dict,
    sample_project: Project,
):
    # Admin sees it
    res_admin = client.get("/api/v1/projects/", headers=admin_headers)
    assert res_admin.status_code == 200
    assert res_admin.json()["total"] >= 1

    # Member user sees it
    res_user = client.get("/api/v1/projects/", headers=user_headers)
    assert res_user.status_code == 200
    assert res_user.json()["total"] >= 1

    # Non-member user does NOT see it
    res_other = client.get("/api/v1/projects/", headers=other_user_headers)
    assert res_other.status_code == 200
    assert res_other.json()["total"] == 0


def test_add_and_remove_project_member(
    client: TestClient,
    admin_headers: dict,
    sample_project: Project,
    other_user: User,
):
    # Add member
    res_add = client.post(
        f"/api/v1/projects/{sample_project.id}/members",
        headers=admin_headers,
        json={"user_id": other_user.id, "role_in_project": "MEMBER"},
    )
    assert res_add.status_code == 201
    assert res_add.json()["user_id"] == other_user.id

    # Remove member
    res_remove = client.delete(
        f"/api/v1/projects/{sample_project.id}/members/{other_user.id}",
        headers=admin_headers,
    )
    assert res_remove.status_code == 200


def test_archive_project(client: TestClient, admin_headers: dict, sample_project: Project):
    response = client.post(
        f"/api/v1/projects/{sample_project.id}/archive",
        headers=admin_headers,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "ARCHIVED"
