from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.project import ProjectStatus
from app.models.project_member import ProjectMemberRole
from app.schemas.document import DocumentOut
from app.schemas.task import TaskOut
from app.schemas.user import UserOut


class ProjectBase(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.ACTIVE


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=255)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None


class ProjectMemberCreate(BaseModel):
    user_id: int
    role_in_project: ProjectMemberRole = ProjectMemberRole.MEMBER


class ProjectMemberOut(BaseModel):
    id: int
    project_id: int
    user_id: int
    role_in_project: ProjectMemberRole
    joined_at: datetime
    user: Optional[UserOut] = None

    model_config = {"from_attributes": True}


class ProjectOut(ProjectBase):
    id: int
    created_by_id: int
    created_at: datetime
    updated_at: datetime
    creator: Optional[UserOut] = None
    member_count: int = 0
    task_count: int = 0
    document_count: int = 0

    model_config = {"from_attributes": True}


class ProjectDetailOut(ProjectOut):
    members: List[ProjectMemberOut] = []
    tasks: List[TaskOut] = []
    documents: List[DocumentOut] = []

    model_config = {"from_attributes": True}
