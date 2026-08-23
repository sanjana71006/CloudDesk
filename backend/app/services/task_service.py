from datetime import datetime, timezone
from typing import List, Optional, Tuple

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BadRequestException, ForbiddenException, NotFoundException
from app.models.project_member import ProjectMember
from app.models.task import Task, TaskPriority, TaskStatus
from app.models.user import User, UserRole
from app.schemas.task import TaskCreate, TaskStatsOut, TaskUpdate
from app.services.project_service import ProjectService


class TaskService:
    @staticmethod
    def get_by_id(db: Session, task_id: int) -> Optional[Task]:
        return db.scalar(
            select(Task)
            .where(Task.id == task_id)
            .options(
                selectinload(Task.creator),
                selectinload(Task.assignee),
                selectinload(Task.project),
            )
        )

    @staticmethod
    def get_tasks(
        db: Session,
        user: User,
        project_id: Optional[int] = None,
        status: Optional[TaskStatus] = None,
        priority: Optional[TaskPriority] = None,
        assignee_id: Optional[int] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> Tuple[List[dict], int]:
        query = select(Task).options(
            selectinload(Task.creator),
            selectinload(Task.assignee),
            selectinload(Task.project),
        )

        # RBAC Filtering
        if user.role != UserRole.ADMIN:
            subquery_user_projects = select(ProjectMember.project_id).where(
                ProjectMember.user_id == user.id
            )
            query = query.where(
                or_(
                    Task.project_id.in_(subquery_user_projects),
                    Task.creator_id == user.id,
                    Task.assignee_id == user.id,
                )
            )

        if project_id is not None:
            query = query.where(Task.project_id == project_id)
        if status is not None:
            query = query.where(Task.status == status)
        if priority is not None:
            query = query.where(Task.priority == priority)
        if assignee_id is not None:
            query = query.where(Task.assignee_id == assignee_id)
        if search:
            search_str = f"%{search.strip()}%"
            query = query.where(
                or_(
                    Task.title.ilike(search_str),
                    Task.description.ilike(search_str),
                )
            )

        total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
        tasks = list(db.scalars(query.order_by(Task.id.desc()).offset(skip).limit(limit)).all())

        results = []
        for t in tasks:
            creator_data = None
            if t.creator:
                creator_data = {
                    "id": t.creator.id,
                    "email": t.creator.email,
                    "full_name": t.creator.full_name,
                    "role": t.creator.role,
                    "is_active": t.creator.is_active,
                    "created_at": t.creator.created_at,
                    "updated_at": t.creator.updated_at,
                }
            assignee_data = None
            if t.assignee:
                assignee_data = {
                    "id": t.assignee.id,
                    "email": t.assignee.email,
                    "full_name": t.assignee.full_name,
                    "role": t.assignee.role,
                    "is_active": t.assignee.is_active,
                    "created_at": t.assignee.created_at,
                    "updated_at": t.assignee.updated_at,
                }

            results.append(
                {
                    "id": t.id,
                    "title": t.title,
                    "description": t.description,
                    "status": t.status,
                    "priority": t.priority,
                    "due_date": t.due_date,
                    "project_id": t.project_id,
                    "creator_id": t.creator_id,
                    "assignee_id": t.assignee_id,
                    "created_at": t.created_at,
                    "updated_at": t.updated_at,
                    "creator": creator_data,
                    "assignee": assignee_data,
                    "project_title": t.project.title if t.project else None,
                }
            )

        return results, total

    @staticmethod
    def create_task(db: Session, task_in: TaskCreate, current_user: User) -> Task:
        # Check project membership or admin
        if not ProjectService.is_member_or_admin(db, task_in.project_id, current_user):
            raise ForbiddenException(
                detail="You must be a member of the project to create tasks in it"
            )

        # If assignee_id specified, check that assignee exists and belongs to project
        if task_in.assignee_id:
            assignee = db.scalar(select(User).where(User.id == task_in.assignee_id))
            if not assignee:
                raise BadRequestException(detail="Assignee not found")
            if not ProjectService.is_member_or_admin(db, task_in.project_id, assignee):
                raise BadRequestException(detail="Assignee must be a member of this project")

        task = Task(
            title=task_in.title.strip(),
            description=task_in.description.strip() if task_in.description else None,
            status=task_in.status,
            priority=task_in.priority,
            due_date=task_in.due_date,
            project_id=task_in.project_id,
            creator_id=current_user.id,
            assignee_id=task_in.assignee_id,
        )
        db.add(task)
        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def update_task(db: Session, task_id: int, task_in: TaskUpdate, current_user: User) -> Task:
        task = TaskService.get_by_id(db, task_id)
        if not task:
            raise NotFoundException(detail="Task not found")

        # Authorization: must be admin, project member, creator, or assignee
        if not ProjectService.is_member_or_admin(db, task.project_id, current_user):
            raise ForbiddenException(detail="You do not have access to this task's project")

        if task_in.title is not None:
            task.title = task_in.title.strip()
        if task_in.description is not None:
            task.description = task_in.description.strip() if task_in.description else None
        if task_in.status is not None:
            task.status = task_in.status
        if task_in.priority is not None:
            task.priority = task_in.priority
        if task_in.due_date is not None:
            task.due_date = task_in.due_date
        if task_in.assignee_id is not None:
            if task_in.assignee_id == 0:
                task.assignee_id = None
            else:
                assignee = db.scalar(select(User).where(User.id == task_in.assignee_id))
                if not assignee:
                    raise BadRequestException(detail="Assignee not found")
                if not ProjectService.is_member_or_admin(db, task.project_id, assignee):
                    raise BadRequestException(detail="Assignee must be a member of this project")
                task.assignee_id = task_in.assignee_id

        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def delete_task(db: Session, task_id: int, current_user: User) -> bool:
        task = TaskService.get_by_id(db, task_id)
        if not task:
            raise NotFoundException(detail="Task not found")

        # Check authorization: admin, task creator, or project creator
        if (
            current_user.role != UserRole.ADMIN
            and task.creator_id != current_user.id
            and task.project.created_by_id != current_user.id
        ):
            raise ForbiddenException(detail="You do not have permission to delete this task")

        db.delete(task)
        db.commit()
        return True

    @staticmethod
    def get_task_stats(db: Session, user: User, project_id: Optional[int] = None) -> TaskStatsOut:
        query = select(Task)
        if user.role != UserRole.ADMIN:
            subquery_user_projects = select(ProjectMember.project_id).where(
                ProjectMember.user_id == user.id
            )
            query = query.where(
                or_(
                    Task.project_id.in_(subquery_user_projects),
                    Task.creator_id == user.id,
                    Task.assignee_id == user.id,
                )
            )

        if project_id:
            query = query.where(Task.project_id == project_id)

        all_tasks = list(db.scalars(query).all())
        now = datetime.now(timezone.utc)

        total_tasks = len(all_tasks)
        pending_tasks = sum(1 for t in all_tasks if t.status == TaskStatus.TODO)
        in_progress_tasks = sum(1 for t in all_tasks if t.status == TaskStatus.IN_PROGRESS)
        completed_tasks = sum(1 for t in all_tasks if t.status == TaskStatus.COMPLETED)

        # Overdue tasks: incomplete and due_date in past
        overdue_tasks = 0
        for t in all_tasks:
            if t.status != TaskStatus.COMPLETED and t.due_date:
                # Ensure timezone awareness comparison
                t_due = t.due_date if t.due_date.tzinfo else t.due_date.replace(tzinfo=timezone.utc)
                if t_due < now:
                    overdue_tasks += 1

        return TaskStatsOut(
            total_tasks=total_tasks,
            pending_tasks=pending_tasks,
            in_progress_tasks=in_progress_tasks,
            completed_tasks=completed_tasks,
            overdue_tasks=overdue_tasks,
        )
