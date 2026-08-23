from typing import List

from pydantic import BaseModel

from app.schemas.audit_log import AuditLogOut


class SystemStatsOut(BaseModel):
    total_users: int
    active_users: int
    total_projects: int
    active_projects: int
    total_tasks: int
    completed_tasks: int
    total_documents: int
    storage_used_bytes: int
    recent_audit_logs: List[AuditLogOut] = []
