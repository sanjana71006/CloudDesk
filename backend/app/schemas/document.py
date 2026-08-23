from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.schemas.user import UserOut


class DocumentBase(BaseModel):
    original_name: str
    file_size: int
    mime_type: str


class DocumentOut(DocumentBase):
    id: int
    filename: str
    project_id: int
    uploader_id: int
    created_at: datetime
    uploader: Optional[UserOut] = None
    project_title: Optional[str] = None

    model_config = {"from_attributes": True}


class DocumentUploadResponse(BaseModel):
    document: DocumentOut
    message: str
