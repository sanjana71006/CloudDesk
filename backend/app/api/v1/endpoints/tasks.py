from typing import Any, Optional

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_client_ip, get_current_active_user, get_db
from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.task import TaskPriority, TaskStatus
from app.models.user import User
from app.schemas.task import (
    TaskCreate,
    TaskOut,
    TaskStatsOut,
    TaskStatusUpdate,
    TaskUpdate,
)
from app.services.audit_service import log_audit_event
from app.services.project_service import ProjectService
from app.services.task_service import TaskService

router = APIRouter()


@router.get("/stats/summary", response_model=TaskStatsOut)
def get_task_summary_stats(
    project_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Get aggregated task metrics for dashboard widgets."""
    return TaskService.get_task_stats(db, user=current_user, project_id=project_id)


@router.get("/", response_model=dict)
def list_tasks(
    project_id: Optional[int] = Query(None),
    status: Optional[TaskStatus] = Query(None),
    priority: Optional[TaskPriority] = Query(None),
    assignee_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """List tasks matching query filters with access control."""
    skip = (page - 1) * page_size
    tasks, total = TaskService.get_tasks(
        db,
        user=current_user,
        project_id=project_id,
        status=status,
        priority=priority,
        assignee_id=assignee_id,
        search=search,
        skip=skip,
        limit=page_size,
    )
    return {
        "items": tasks,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("/", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: TaskCreate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Create a new task under a project."""
    task = TaskService.create_task(db, task_in, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="TASK_CREATE",
        resource_type="TASK",
        resource_id=str(task.id),
        details={
            "title": task.title,
            "project_id": task.project_id,
            "status": task.status.value,
            "priority": task.priority.value,
            "assignee_id": task.assignee_id,
        },
        ip_address=get_client_ip(request),
    )
    return task


@router.get("/{task_id}", response_model=TaskOut)
def get_task(
    task_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Get single task details."""
    task = TaskService.get_by_id(db, task_id)
    if not task:
        raise NotFoundException(detail="Task not found")

    if not ProjectService.is_member_or_admin(db, task.project_id, current_user):
        raise ForbiddenException(detail="You do not have access to view this task")

    return task


@router.put("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    task_in: TaskUpdate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Update task details."""
    task = TaskService.update_task(db, task_id, task_in, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="TASK_UPDATE",
        resource_type="TASK",
        resource_id=str(task.id),
        details={"updated_fields": task_in.model_dump(exclude_unset=True)},
        ip_address=get_client_ip(request),
    )
    return task


@router.patch("/{task_id}/status", response_model=TaskOut)
def update_task_status(
    task_id: int,
    status_in: TaskStatusUpdate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Quick update for task progress status."""
    task_in = TaskUpdate(status=status_in.status)
    task = TaskService.update_task(db, task_id, task_in, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="TASK_STATUS_UPDATE",
        resource_type="TASK",
        resource_id=str(task.id),
        details={"new_status": status_in.status.value},
        ip_address=get_client_ip(request),
    )
    return task


@router.delete("/{task_id}", status_code=status.HTTP_200_OK)
def delete_task(
    task_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Delete a task."""
    TaskService.delete_task(db, task_id, current_user)
    log_audit_event(
        db=db,
        user_id=current_user.id,
        action="TASK_DELETE",
        resource_type="TASK",
        resource_id=str(task_id),
        details={"deleted_task_id": task_id},
        ip_address=get_client_ip(request),
    )
    return {"message": "Task deleted successfully"}
