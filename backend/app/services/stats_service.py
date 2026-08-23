from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.audit_log import AuditLog
from app.models.document import Document
from app.models.project import Project, ProjectStatus
from app.models.task import Task, TaskStatus
from app.models.user import User
from app.schemas.audit_log import AuditLogOut
from app.schemas.stats import SystemStatsOut


class StatsService:
    @staticmethod
    def get_overview_stats(db: Session) -> SystemStatsOut:
        total_users = db.scalar(select(func.count(User.id))) or 0
        active_users = db.scalar(select(func.count(User.id)).where(User.is_active.is_(True))) or 0

        total_projects = db.scalar(select(func.count(Project.id))) or 0
        active_projects = (
            db.scalar(select(func.count(Project.id)).where(Project.status == ProjectStatus.ACTIVE))
            or 0
        )

        total_tasks = db.scalar(select(func.count(Task.id))) or 0
        completed_tasks = (
            db.scalar(select(func.count(Task.id)).where(Task.status == TaskStatus.COMPLETED)) or 0
        )

        total_documents = db.scalar(select(func.count(Document.id))) or 0
        storage_used_bytes = db.scalar(select(func.coalesce(func.sum(Document.file_size), 0))) or 0

        # Recent 10 audit logs with user info
        recent_logs = list(
            db.scalars(
                select(AuditLog)
                .options(selectinload(AuditLog.user))
                .order_by(AuditLog.id.desc())
                .limit(10)
            ).all()
        )

        logs_out = []
        for log in recent_logs:
            logs_out.append(
                AuditLogOut(
                    id=log.id,
                    user_id=log.user_id,
                    action=log.action,
                    resource_type=log.resource_type,
                    resource_id=log.resource_id,
                    details=log.details,
                    ip_address=log.ip_address,
                    created_at=log.created_at,
                    user_email=log.user.email if log.user else None,
                    user_full_name=log.user.full_name if log.user else None,
                )
            )

        return SystemStatsOut(
            total_users=total_users,
            active_users=active_users,
            total_projects=total_projects,
            active_projects=active_projects,
            total_tasks=total_tasks,
            completed_tasks=completed_tasks,
            total_documents=total_documents,
            storage_used_bytes=int(storage_used_bytes),
            recent_audit_logs=logs_out,
        )
