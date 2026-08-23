from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog

# Sensitive keys that must NEVER be persisted in audit logs
SENSITIVE_KEYS = {
    "password",
    "hashed_password",
    "current_password",
    "new_password",
    "token",
    "access_token",
    "secret",
    "secret_key",
    "authorization",
    "credentials",
    "api_key",
}


def sanitize_audit_details(details: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """Recursively strip any sensitive parameters before logging."""
    if not details:
        return details

    cleaned = {}
    for k, v in details.items():
        if k.lower() in SENSITIVE_KEYS:
            continue
        if isinstance(v, dict):
            cleaned[k] = sanitize_audit_details(v)
        else:
            cleaned[k] = v
    return cleaned


def log_audit_event(
    db: Session,
    user_id: Optional[int],
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
) -> AuditLog:
    """Create and persist a sanitized audit log record."""
    safe_details = sanitize_audit_details(details)
    log_entry = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id) if resource_id is not None else None,
        details=safe_details,
        ip_address=ip_address,
    )
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    return log_entry
