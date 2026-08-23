from fastapi.testclient import TestClient

from app.models.project import Project
from app.models.user import User


def test_create_and_update_task(
    client: TestClient,
    user_headers: dict,
    sample_project: Project,
    normal_user: User,
):
    # Create task
    res_create = client.post(
        "/api/v1/tasks/",
        headers=user_headers,
        json={
            "title": "Implement Test Suite",
            "description": "Write comprehensive unit and integration tests.",
            "status": "TODO",
            "priority": "HIGH",
            "project_id": sample_project.id,
            "assignee_id": normal_user.id,
        },
    )
    assert res_create.status_code == 201
    task_data = res_create.json()
    assert task_data["title"] == "Implement Test Suite"
    assert task_data["status"] == "TODO"
    task_id = task_data["id"]

    # Update status
    res_status = client.patch(
        f"/api/v1/tasks/{task_id}/status",
        headers=user_headers,
        json={"status": "IN_PROGRESS"},
    )
    assert res_status.status_code == 200
    assert res_status.json()["status"] == "IN_PROGRESS"


def test_non_member_cannot_create_task(
    client: TestClient,
    other_user_headers: dict,
    sample_project: Project,
):
    response = client.post(
        "/api/v1/tasks/",
        headers=other_user_headers,
        json={
            "title": "Unauthorized Task",
            "project_id": sample_project.id,
        },
    )
    assert response.status_code == 403


def test_task_stats_summary(
    client: TestClient,
    user_headers: dict,
    sample_project: Project,
):
    # Add a task
    client.post(
        "/api/v1/tasks/",
        headers=user_headers,
        json={
            "title": "Stats Testing Task",
            "status": "TODO",
            "priority": "LOW",
            "project_id": sample_project.id,
        },
    )

    res_stats = client.get("/api/v1/tasks/stats/summary", headers=user_headers)
    assert res_stats.status_code == 200
    stats = res_stats.json()
    assert "total_tasks" in stats
    assert stats["total_tasks"] >= 1
    assert "pending_tasks" in stats
