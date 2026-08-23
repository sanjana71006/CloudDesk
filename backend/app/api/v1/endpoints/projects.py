from typing import Any, Optional

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_client_ip, get_current_active_user, get_db
from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.project import ProjectStatus
from app.models.user import User
from app.schemas.project import (
    ProjectCreate,
    ProjectDetailOut,
    ProjectMemberCreate,
    ProjectMemberOut,
    ProjectOut,
    ProjectUpdate,
)
from app.services.audit_service import log_audit_event
from app.services.project_service import ProjectService

router = APIRouter()


@router.get("/", response_model=dict)
def list_projects(
    search: Optional[str] = Query(None),
    status: Optional[ProjectStatus] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """List projects accessible to the current user (all for Admin, assigned for User)."""
    skip = (page - 1) * page_size
    projects, total = ProjectService.get_projects(
        db,
        user=current_user,
        search=search,
        status=status,
        skip=skip,
        limit=page_size,
    )
    return {
        "items": projects,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("/", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    project_in: ProjectCreate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Create a new project. The creator is automatically added as a project lead."""
    project = ProjectService.create_project(db, project_in, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="PROJECT_CREATE",
        resource_type="PROJECT",
        resource_id=str(project.id),
        details={"title": project.title, "status": project.status.value},
        ip_address=get_client_ip(request),
    )
    return ProjectOut(
        id=project.id,
        title=project.title,
        description=project.description,
        status=project.status,
        created_by_id=project.created_by_id,
        created_at=project.created_at,
        updated_at=project.updated_at,
        creator=project.creator,
        member_count=1,
        task_count=0,
        document_count=0,
    )


@router.get("/{project_id}", response_model=ProjectDetailOut)
def get_project_details(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Get project details including members, tasks, and documents with access verification."""
    project = ProjectService.get_by_id(db, project_id)
    if not project:
        raise NotFoundException(detail="Project not found")

    if not ProjectService.is_member_or_admin(db, project_id, current_user):
        raise ForbiddenException(detail="You do not have access to view this project")

    return ProjectDetailOut(
        id=project.id,
        title=project.title,
        description=project.description,
        status=project.status,
        created_by_id=project.created_by_id,
        created_at=project.created_at,
        updated_at=project.updated_at,
        creator=project.creator,
        member_count=len(project.members),
        task_count=len(project.tasks),
        document_count=len(project.documents),
        members=project.members,
        tasks=project.tasks,
        documents=project.documents,
    )


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    project_in: ProjectUpdate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Update project details (Admin or Project Creator)."""
    project = ProjectService.update_project(db, project_id, project_in, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="PROJECT_UPDATE",
        resource_type="PROJECT",
        resource_id=str(project.id),
        details={"updated_fields": project_in.model_dump(exclude_unset=True)},
        ip_address=get_client_ip(request),
    )
    return project


@router.post("/{project_id}/archive", response_model=ProjectOut)
def archive_project(
    project_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Archive a project (Admin or Project Creator)."""
    project = ProjectService.archive_project(db, project_id, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="PROJECT_ARCHIVE",
        resource_type="PROJECT",
        resource_id=str(project.id),
        details={"title": project.title},
        ip_address=get_client_ip(request),
    )
    return project


@router.post(
    "/{project_id}/members", response_model=ProjectMemberOut, status_code=status.HTTP_201_CREATED
)
def add_project_member(
    project_id: int,
    member_in: ProjectMemberCreate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Add a user as a member to the project."""
    member = ProjectService.add_member(db, project_id, member_in, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="PROJECT_MEMBER_ADD",
        resource_type="PROJECT",
        resource_id=str(project_id),
        details={"added_user_id": member_in.user_id, "role": member_in.role_in_project.value},
        ip_address=get_client_ip(request),
    )
    return member


@router.delete("/{project_id}/members/{user_id}", status_code=status.HTTP_200_OK)
def remove_project_member(
    project_id: int,
    user_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Remove a user from a project."""
    ProjectService.remove_member(db, project_id, user_id, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="PROJECT_MEMBER_REMOVE",
        resource_type="PROJECT",
        resource_id=str(project_id),
        details={"removed_user_id": user_id},
        ip_address=get_client_ip(request),
    )
    return {"message": "Member removed successfully"}
