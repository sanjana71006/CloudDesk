import io

from fastapi.testclient import TestClient

from app.models.project import Project


def test_upload_and_download_document(
    client: TestClient,
    user_headers: dict,
    sample_project: Project,
):
    file_content = b"Sample CloudDesk test content."
    file_name = "test_document.txt"

    # Upload
    res_upload = client.post(
        "/api/v1/documents/upload",
        headers=user_headers,
        data={"project_id": str(sample_project.id)},
        files={"file": (file_name, io.BytesIO(file_content), "text/plain")},
    )
    assert res_upload.status_code == 201
    doc_data = res_upload.json()["document"]
    assert doc_data["original_name"] == file_name
    doc_id = doc_data["id"]

    # Download
    res_download = client.get(
        f"/api/v1/documents/{doc_id}/download",
        headers=user_headers,
    )
    assert res_download.status_code == 200
    assert res_download.content == file_content

    # Delete
    res_delete = client.delete(
        f"/api/v1/documents/{doc_id}",
        headers=user_headers,
    )
    assert res_delete.status_code == 200


def test_reject_invalid_file_extension(
    client: TestClient,
    user_headers: dict,
    sample_project: Project,
):
    file_content = b"malicious executable payload"
    res_upload = client.post(
        "/api/v1/documents/upload",
        headers=user_headers,
        data={"project_id": str(sample_project.id)},
        files={"file": ("danger.exe", io.BytesIO(file_content), "application/x-msdownload")},
    )
    assert res_upload.status_code == 400
    assert "Invalid file extension" in res_upload.json()["detail"]


def test_non_member_cannot_download_document(
    client: TestClient,
    user_headers: dict,
    other_user_headers: dict,
    sample_project: Project,
):
    file_content = b"Secret project notes"
    res_upload = client.post(
        "/api/v1/documents/upload",
        headers=user_headers,
        data={"project_id": str(sample_project.id)},
        files={"file": ("notes.txt", io.BytesIO(file_content), "text/plain")},
    )
    doc_id = res_upload.json()["document"]["id"]

    res_download = client.get(
        f"/api/v1/documents/{doc_id}/download",
        headers=other_user_headers,
    )
    assert res_download.status_code == 403
