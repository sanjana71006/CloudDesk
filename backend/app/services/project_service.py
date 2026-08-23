from typing import List, Optional, Tuple

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BadRequestException, ForbiddenException, NotFoundException
from app.models.document import Document
from app.models.project import Project, ProjectStatus
from app.models.project_member import ProjectMember, ProjectMemberRole
from app.models.task import Task
from app.models.user import User, UserRole
from app.schemas.project import ProjectCreate, ProjectMemberCreate, ProjectUpdate


class ProjectService:
    @staticmethod
    def get_by_id(db: Session, project_id: int) -> Optional[Project]:
        return db.scalar(
            select(Project)
            .where(Project.id == project_id)
            .options(
                selectinload(Project.creator),
                selectinload(Project.members).selectinload(ProjectMember.user),
                selectinload(Project.tasks).selectinload(Task.assignee),
                selectinload(Project.tasks).selectinload(Task.creator),
                selectinload(Project.documents).selectinload(Document.uploader),
            )
        )

    @staticmethod
    def is_member_or_admin(db: Session, project_id: int, user: User) -> bool:
        if user.role == UserRole.ADMIN:
            return True
        # Check if creator
        project = db.scalar(select(Project).where(Project.id == project_id))
        if project and project.created_by_id == user.id:
            return True
        # Check membership
        membership = db.scalar(
            select(ProjectMember).where(
                and_(ProjectMember.project_id == project_id, ProjectMember.user_id == user.id)
            )
        )
        return membership is not None

    @staticmethod
    def get_projects(
        db: Session,
        user: User,
        search: Optional[str] = None,
        status: Optional[ProjectStatus] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> Tuple[List[dict], int]:
        query = select(Project).options(selectinload(Project.creator))

        # If regular USER, filter to projects created by them or where they are members
        if user.role != UserRole.ADMIN:
            subquery_members = select(ProjectMember.project_id).where(
                ProjectMember.user_id == user.id
            )
            query = query.where(
                or_(Project.created_by_id == user.id, Project.id.in_(subquery_members))
            )

        if search:
            query = query.where(Project.title.ilike(f"%{search.strip()}%"))

        if status:
            query = query.where(Project.status == status)

        total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
        projects = list(
            db.scalars(query.order_by(Project.id.desc()).offset(skip).limit(limit)).all()
        )

        # Annotate counts
        result = []
        for p in projects:
            member_count = (
                db.scalar(
                    select(func.count(ProjectMember.id)).where(ProjectMember.project_id == p.id)
                )
                or 0
            )
            task_count = db.scalar(select(func.count(Task.id)).where(Task.project_id == p.id)) or 0
            doc_count = (
                db.scalar(select(func.count(Document.id)).where(Document.project_id == p.id)) or 0
            )

            creator_data = None
            if p.creator:
                creator_data = {
                    "id": p.creator.id,
                    "email": p.creator.email,
                    "full_name": p.creator.full_name,
                    "role": p.creator.role,
                    "is_active": p.creator.is_active,
                    "created_at": p.creator.created_at,
                    "updated_at": p.creator.updated_at,
                }

            p_dict = {
                "id": p.id,
                "title": p.title,
                "description": p.description,
                "status": p.status,
                "created_by_id": p.created_by_id,
                "created_at": p.created_at,
                "updated_at": p.updated_at,
                "creator": creator_data,
                "member_count": member_count,
                "task_count": task_count,
                "document_count": doc_count,
            }
            result.append(p_dict)

        return result, total

    @staticmethod
    def create_project(db: Session, project_in: ProjectCreate, current_user: User) -> Project:
        project = Project(
            title=project_in.title.strip(),
            description=project_in.description.strip() if project_in.description else None,
            status=project_in.status or ProjectStatus.ACTIVE,
            created_by_id=current_user.id,
        )
        db.add(project)
        db.flush()

        # Add creator automatically as project LEAD member
        member = ProjectMember(
            project_id=project.id,
            user_id=current_user.id,
            role_in_project=ProjectMemberRole.LEAD,
        )
        db.add(member)
        db.commit()
        db.refresh(project)
        return project

    @staticmethod
    def update_project(
        db: Session, project_id: int, project_in: ProjectUpdate, current_user: User
    ) -> Project:
        project = ProjectService.get_by_id(db, project_id)
        if not project:
            raise NotFoundException(detail="Project not found")

        # Authorization: ADMIN or Creator
        if current_user.role != UserRole.ADMIN and project.created_by_id != current_user.id:
            raise ForbiddenException(
                detail="Only project creators or administrators can update project details"
            )

        if project_in.title is not None:
            project.title = project_in.title.strip()
        if project_in.description is not None:
            project.description = project_in.description.strip() if project_in.description else None
        if project_in.status is not None:
            project.status = project_in.status

        db.commit()
        db.refresh(project)
        return project

    @staticmethod
    def archive_project(db: Session, project_id: int, current_user: User) -> Project:
        project = ProjectService.get_by_id(db, project_id)
        if not project:
            raise NotFoundException(detail="Project not found")

        if current_user.role != UserRole.ADMIN and project.created_by_id != current_user.id:
            raise ForbiddenException(
                detail="Only project creators or administrators can archive a project"
            )

        project.status = ProjectStatus.ARCHIVED
        db.commit()
        db.refresh(project)
        return project

    @staticmethod
    def add_member(
        db: Session, project_id: int, member_in: ProjectMemberCreate, current_user: User
    ) -> ProjectMember:
        project = ProjectService.get_by_id(db, project_id)
        if not project:
            raise NotFoundException(detail="Project not found")

        # Check authorization to add member
        if current_user.role != UserRole.ADMIN and project.created_by_id != current_user.id:
            raise ForbiddenException(
                detail="You do not have permission to add members to this project"
            )

        # Check target user
        user = db.scalar(select(User).where(User.id == member_in.user_id))
        if not user:
            raise NotFoundException(detail="Target user not found")

        # Check if already a member
        existing = db.scalar(
            select(ProjectMember).where(
                and_(
                    ProjectMember.project_id == project_id,
                    ProjectMember.user_id == member_in.user_id,
                )
            )
        )
        if existing:
            raise BadRequestException(detail="User is already a member of this project")

        member = ProjectMember(
            project_id=project_id,
            user_id=member_in.user_id,
            role_in_project=member_in.role_in_project,
        )
        db.add(member)
        db.commit()
        db.refresh(member)
        return member

    @staticmethod
    def remove_member(db: Session, project_id: int, user_id: int, current_user: User) -> bool:
        project = ProjectService.get_by_id(db, project_id)
        if not project:
            raise NotFoundException(detail="Project not found")

        if (
            current_user.role != UserRole.ADMIN
            and project.created_by_id != current_user.id
            and current_user.id != user_id
        ):
            raise ForbiddenException(
                detail="You do not have permission to remove members from this project"
            )

        # Cannot remove the project creator unless done by admin
        if project.created_by_id == user_id and current_user.role != UserRole.ADMIN:
            raise BadRequestException(detail="Cannot remove the project creator from the project")

        member = db.scalar(
            select(ProjectMember).where(
                and_(ProjectMember.project_id == project_id, ProjectMember.user_id == user_id)
            )
        )
        if not member:
            raise NotFoundException(detail="User is not a member of this project")

        db.delete(member)
        db.commit()
        return True
