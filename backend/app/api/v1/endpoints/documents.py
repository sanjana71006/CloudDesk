from typing import Any, Optional

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile, status
from fastapi.responses import FileResponse, RedirectResponse
from sqlalchemy.orm import Session

from app.api.deps import get_client_ip, get_current_active_user, get_db
from app.models.user import User
from app.schemas.document import DocumentOut, DocumentUploadResponse
from app.services.audit_service import log_audit_event
from app.services.document_service import DocumentService

router = APIRouter()


@router.post("/upload", response_model=DocumentUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    project_id: int = Form(...),
    file: UploadFile = File(...),
    request: Request = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Upload a document to a project with security, type, and size validation."""
    doc = await DocumentService.upload_document(
        db=db,
        file=file,
        project_id=project_id,
        current_user=current_user,
    )
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="DOCUMENT_UPLOAD",
        resource_type="DOCUMENT",
        resource_id=str(doc.id),
        details={
            "original_name": doc.original_name,
            "file_size": doc.file_size,
            "mime_type": doc.mime_type,
            "project_id": doc.project_id,
        },
        ip_address=get_client_ip(request) if request else None,
    )
    doc_dict = {
        "id": doc.id,
        "filename": doc.filename,
        "original_name": doc.original_name,
        "file_size": doc.file_size,
        "mime_type": doc.mime_type,
        "project_id": doc.project_id,
        "uploader_id": doc.uploader_id,
        "created_at": doc.created_at,
        "uploader": current_user,
        "project_title": doc.project.title if doc.project else None,
    }
    return DocumentUploadResponse(
        document=DocumentOut.model_validate(doc_dict),
        message="Document uploaded successfully",
    )


@router.get("/", response_model=dict)
def list_documents(
    project_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """List documents accessible to current user with search and pagination."""
    skip = (page - 1) * page_size
    docs, total = DocumentService.get_documents(
        db,
        user=current_user,
        project_id=project_id,
        search=search,
        skip=skip,
        limit=page_size,
    )
    return {
        "items": docs,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Download a document with access permission validation."""
    doc, file_path = DocumentService.get_document_for_download(db, document_id, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="DOCUMENT_DOWNLOAD",
        resource_type="DOCUMENT",
        resource_id=str(doc.id),
        details={"original_name": doc.original_name, "project_id": doc.project_id},
        ip_address=get_client_ip(request),
    )
    if file_path.startswith(("http://", "https://")):
        return RedirectResponse(url=file_path, status_code=status.HTTP_307_TEMPORARY_REDIRECT)
    return FileResponse(
        path=file_path,
        media_type=doc.mime_type,
        filename=doc.original_name,
    )


@router.delete("/{document_id}", status_code=status.HTTP_200_OK)
def delete_document(
    document_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Delete a document and its stored physical file."""
    doc = DocumentService.get_by_id(db, document_id)
    doc_name = doc.original_name if doc else "unknown"
    proj_id = doc.project_id if doc else 0

    DocumentService.delete_document(db, document_id, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="DOCUMENT_DELETE",
        resource_type="DOCUMENT",
        resource_id=str(document_id),
        details={"original_name": doc_name, "project_id": proj_id},
        ip_address=get_client_ip(request),
    )
    return {"message": "Document deleted successfully"}
