import os
import uuid
from typing import List, Optional, Tuple

from fastapi import UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.core.exceptions import BadRequestException, ForbiddenException, NotFoundException
from app.models.document import Document
from app.models.project_member import ProjectMember
from app.models.user import User, UserRole
from app.services.project_service import ProjectService
from app.services.storage import get_storage_service

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
    "text/plain",
    "image/png",
    "image/jpeg",
    "image/pjpeg",
}


class DocumentService:
    @staticmethod
    def validate_file(file: UploadFile, file_size: int) -> None:
        """Validate file size, extension, and MIME type."""
        if file_size > settings.MAX_UPLOAD_SIZE_BYTES:
            max_mb = settings.MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)
            raise BadRequestException(
                detail=f"File size exceeds maximum allowed limit of {max_mb} MB."
            )

        if not file.filename:
            raise BadRequestException(detail="Filename must not be empty.")

        ext = os.path.splitext(file.filename)[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            allowed_str = ", ".join(ALLOWED_EXTENSIONS)
            raise BadRequestException(
                detail=f"Invalid file extension '{ext}'. Allowed extensions: {allowed_str}"
            )

        if file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES:
            raise BadRequestException(detail=f"Invalid MIME type '{file.content_type}'.")

    @staticmethod
    def get_by_id(db: Session, document_id: int) -> Optional[Document]:
        return db.scalar(
            select(Document)
            .where(Document.id == document_id)
            .options(
                selectinload(Document.uploader),
                selectinload(Document.project),
            )
        )

    @staticmethod
    def get_documents(
        db: Session,
        user: User,
        project_id: Optional[int] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> Tuple[List[dict], int]:
        query = select(Document).options(
            selectinload(Document.uploader),
            selectinload(Document.project),
        )

        if user.role != UserRole.ADMIN:
            subquery_user_projects = select(ProjectMember.project_id).where(
                ProjectMember.user_id == user.id
            )
            query = query.where(
                or_(
                    Document.project_id.in_(subquery_user_projects),
                    Document.uploader_id == user.id,
                )
            )

        if project_id is not None:
            query = query.where(Document.project_id == project_id)

        if search:
            query = query.where(Document.original_name.ilike(f"%{search.strip()}%"))

        total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
        documents = list(
            db.scalars(query.order_by(Document.id.desc()).offset(skip).limit(limit)).all()
        )

        results = []
        for d in documents:
            uploader_data = None
            if d.uploader:
                uploader_data = {
                    "id": d.uploader.id,
                    "email": d.uploader.email,
                    "full_name": d.uploader.full_name,
                    "role": d.uploader.role,
                    "is_active": d.uploader.is_active,
                    "created_at": d.uploader.created_at,
                    "updated_at": d.uploader.updated_at,
                }

            results.append(
                {
                    "id": d.id,
                    "filename": d.filename,
                    "original_name": d.original_name,
                    "file_size": d.file_size,
                    "mime_type": d.mime_type,
                    "project_id": d.project_id,
                    "uploader_id": d.uploader_id,
                    "created_at": d.created_at,
                    "uploader": uploader_data,
                    "project_title": d.project.title if d.project else None,
                }
            )

        return results, total

    @staticmethod
    async def upload_document(
        db: Session,
        file: UploadFile,
        project_id: int,
        current_user: User,
    ) -> Document:
        # Check project membership or admin
        if not ProjectService.is_member_or_admin(db, project_id, current_user):
            raise ForbiddenException(
                detail="You must be a member of this project to upload documents"
            )

        # Read contents to check size
        contents = await file.read()
        file_size = len(contents)
        DocumentService.validate_file(file, file_size)

        # Generate secure unique filename
        ext = os.path.splitext(file.filename)[1].lower()
        secure_filename = f"{uuid.uuid4().hex}{ext}"

        # Save to storage
        storage = get_storage_service()
        file.file.seek(0)
        saved_path = storage.save_file(file.file, secure_filename)

        # Create Document record
        doc = Document(
            filename=secure_filename,
            original_name=os.path.basename(file.filename),
            file_size=file_size,
            mime_type=file.content_type or "application/octet-stream",
            file_path=saved_path,
            project_id=project_id,
            uploader_id=current_user.id,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return doc

    @staticmethod
    def get_document_for_download(
        db: Session, document_id: int, current_user: User
    ) -> Tuple[Document, str]:
        doc = DocumentService.get_by_id(db, document_id)
        if not doc:
            raise NotFoundException(detail="Document not found")

        if not ProjectService.is_member_or_admin(db, doc.project_id, current_user):
            raise ForbiddenException(detail="You do not have access to download this document")

        storage = get_storage_service()
        file_path = storage.get_file_path(doc.filename)
        if not storage.file_exists(doc.filename):
            raise NotFoundException(detail="File not found on storage backend")

        return doc, file_path

    @staticmethod
    def delete_document(db: Session, document_id: int, current_user: User) -> bool:
        doc = DocumentService.get_by_id(db, document_id)
        if not doc:
            raise NotFoundException(detail="Document not found")

        # Authorization: admin, uploader, or project creator
        if (
            current_user.role != UserRole.ADMIN
            and doc.uploader_id != current_user.id
            and doc.project.created_by_id != current_user.id
        ):
            raise ForbiddenException(detail="You do not have permission to delete this document")

        # Delete physical file
        storage = get_storage_service()
        storage.delete_file(doc.filename)

        db.delete(doc)
        db.commit()
        return True
