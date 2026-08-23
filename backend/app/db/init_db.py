from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import get_password_hash
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models.audit_log import AuditLog
from app.models.document import Document
from app.models.project import Project, ProjectStatus
from app.models.project_member import ProjectMember, ProjectMemberRole
from app.models.task import Task, TaskPriority, TaskStatus
from app.models.user import User, UserRole
from app.services.storage import get_storage_service


def init_db(db: Session) -> None:
    # Create tables if not present
    Base.metadata.create_all(bind=engine)

    # 1. Create Default Admin if not exists
    admin = db.query(User).filter(User.email == settings.FIRST_SUPERUSER_EMAIL.lower()).first()
    if not admin:
        admin = User(
            email=settings.FIRST_SUPERUSER_EMAIL.lower(),
            hashed_password=get_password_hash(settings.FIRST_SUPERUSER_PASSWORD),
            full_name=settings.FIRST_SUPERUSER_NAME,
            role=UserRole.ADMIN,
            is_active=True,
        )
        db.add(admin)
        db.flush()
        print(f"Created Admin: {admin.email}")

    # 2. Create Sample Standard Users
    alice = db.query(User).filter(User.email == "alice@clouddesk.dev").first()
    if not alice:
        alice = User(
            email="alice@clouddesk.dev",
            hashed_password=get_password_hash("UserPass123!"),
            full_name="Alice Johnson",
            role=UserRole.USER,
            is_active=True,
        )
        db.add(alice)
        db.flush()
        print(f"Created User: {alice.email}")

    bob = db.query(User).filter(User.email == "bob@clouddesk.dev").first()
    if not bob:
        bob = User(
            email="bob@clouddesk.dev",
            hashed_password=get_password_hash("UserPass123!"),
            full_name="Bob Martinez",
            role=UserRole.USER,
            is_active=True,
        )
        db.add(bob)
        db.flush()
        print(f"Created User: {bob.email}")

    db.commit()

    # 3. Create Sample Projects
    proj1 = db.query(Project).filter(Project.title == "Enterprise Security Architecture").first()
    if not proj1:
        proj1 = Project(
            title="Enterprise Security Architecture",
            description="Comprehensive review and zero-trust framework implementation for corporate assets.",
            status=ProjectStatus.ACTIVE,
            created_by_id=admin.id,
        )
        db.add(proj1)
        db.flush()

        # Members: Admin (Lead), Alice (Lead), Bob (Member)
        db.add(
            ProjectMember(
                project_id=proj1.id, user_id=admin.id, role_in_project=ProjectMemberRole.LEAD
            )
        )
        db.add(
            ProjectMember(
                project_id=proj1.id, user_id=alice.id, role_in_project=ProjectMemberRole.LEAD
            )
        )
        db.add(
            ProjectMember(
                project_id=proj1.id, user_id=bob.id, role_in_project=ProjectMemberRole.MEMBER
            )
        )
        print("Created Project 1: Enterprise Security Architecture")

    proj2 = db.query(Project).filter(Project.title == "Cloud Infrastructure Migration").first()
    if not proj2:
        proj2 = Project(
            title="Cloud Infrastructure Migration",
            description="Containerizing legacy services and establishing zero-downtime CI/CD deployment pipelines.",
            status=ProjectStatus.ACTIVE,
            created_by_id=alice.id,
        )
        db.add(proj2)
        db.flush()

        # Members: Alice (Lead), Bob (Member)
        db.add(
            ProjectMember(
                project_id=proj2.id, user_id=alice.id, role_in_project=ProjectMemberRole.LEAD
            )
        )
        db.add(
            ProjectMember(
                project_id=proj2.id, user_id=bob.id, role_in_project=ProjectMemberRole.MEMBER
            )
        )
        print("Created Project 2: Cloud Infrastructure Migration")

    proj3 = db.query(Project).filter(Project.title == "Legacy Systems Deprecation 2025").first()
    if not proj3:
        proj3 = Project(
            title="Legacy Systems Deprecation 2025",
            description="Decommissioning vintage database instances and exporting cold archival records.",
            status=ProjectStatus.ARCHIVED,
            created_by_id=admin.id,
        )
        db.add(proj3)
        db.flush()
        db.add(
            ProjectMember(
                project_id=proj3.id, user_id=admin.id, role_in_project=ProjectMemberRole.LEAD
            )
        )
        print("Created Project 3: Legacy Systems Deprecation 2025")

    db.commit()

    # 4. Create Sample Tasks
    if proj1 and not db.query(Task).filter(Task.project_id == proj1.id).first():
        now = datetime.now(timezone.utc)
        tasks_p1 = [
            Task(
                title="Conduct Penetration Testing",
                description="Perform automated and manual vulnerability assessment across all API endpoints.",
                status=TaskStatus.IN_PROGRESS,
                priority=TaskPriority.CRITICAL,
                due_date=now + timedelta(days=5),
                project_id=proj1.id,
                creator_id=admin.id,
                assignee_id=alice.id,
            ),
            Task(
                title="Configure JWT & RBAC Middleware",
                description="Ensure all route decorators enforce strict role checks and audit logging hooks.",
                status=TaskStatus.COMPLETED,
                priority=TaskPriority.HIGH,
                due_date=now - timedelta(days=2),
                project_id=proj1.id,
                creator_id=admin.id,
                assignee_id=bob.id,
            ),
            Task(
                title="Audit Third-Party Dependencies",
                description="Scan open-source packages for CVE vulnerabilities using automated security linters.",
                status=TaskStatus.TODO,
                priority=TaskPriority.MEDIUM,
                due_date=now + timedelta(days=12),
                project_id=proj1.id,
                creator_id=alice.id,
                assignee_id=bob.id,
            ),
        ]
        db.add_all(tasks_p1)
        print("Created sample tasks for Project 1")

    if proj2 and not db.query(Task).filter(Task.project_id == proj2.id).first():
        now = datetime.now(timezone.utc)
        tasks_p2 = [
            Task(
                title="Create Docker Compose Topology",
                description="Define multi-container network with frontend, FastAPI backend, and PostgreSQL.",
                status=TaskStatus.COMPLETED,
                priority=TaskPriority.HIGH,
                due_date=now - timedelta(days=1),
                project_id=proj2.id,
                creator_id=alice.id,
                assignee_id=alice.id,
            ),
            Task(
                title="Setup GitHub Actions CI Pipeline",
                description="Automate backend pytest and frontend vitest with linting and Docker build checks.",
                status=TaskStatus.IN_PROGRESS,
                priority=TaskPriority.HIGH,
                due_date=now + timedelta(days=3),
                project_id=proj2.id,
                creator_id=alice.id,
                assignee_id=bob.id,
            ),
        ]
        db.add_all(tasks_p2)
        print("Created sample tasks for Project 2")

    db.commit()

    # 5. Create Sample Documents
    if proj1 and not db.query(Document).filter(Document.project_id == proj1.id).first():
        import io

        storage = get_storage_service()
        sample_filename = "security_spec_v1.txt"
        secure_name = f"seed_{sample_filename}"
        sample_content = b"CloudDesk Platform Security Specifications\nVersion 1.0\nZero-Trust Architecture Document\n"

        file_obj = io.BytesIO(sample_content)
        saved_path = storage.save_file(file_obj, secure_name)

        doc = Document(
            filename=secure_name,
            original_name=sample_filename,
            file_size=len(sample_content),
            mime_type="text/plain",
            file_path=saved_path,
            project_id=proj1.id,
            uploader_id=admin.id,
        )
        db.add(doc)
        print("Created sample document: security_spec_v1.txt")

    # 6. Create Sample Audit Logs
    if not db.query(AuditLog).first():
        now = datetime.now(timezone.utc)
        logs = [
            AuditLog(
                user_id=admin.id,
                action="SYSTEM_INIT",
                resource_type="SYSTEM",
                resource_id="1",
                details={"status": "Initialized CloudDesk Seed Data"},
                ip_address="127.0.0.1",
                created_at=now - timedelta(hours=5),
            ),
            AuditLog(
                user_id=admin.id,
                action="USER_CREATE",
                resource_type="USER",
                resource_id=str(alice.id),
                details={"email": "alice@clouddesk.dev", "role": "USER"},
                ip_address="127.0.0.1",
                created_at=now - timedelta(hours=4),
            ),
            AuditLog(
                user_id=admin.id,
                action="PROJECT_CREATE",
                resource_type="PROJECT",
                resource_id=str(proj1.id if proj1 else 1),
                details={"title": "Enterprise Security Architecture"},
                ip_address="127.0.0.1",
                created_at=now - timedelta(hours=3),
            ),
            AuditLog(
                user_id=alice.id,
                action="LOGIN_SUCCESS",
                resource_type="AUTH",
                resource_id=str(alice.id),
                details={"email": "alice@clouddesk.dev"},
                ip_address="192.168.1.10",
                created_at=now - timedelta(hours=1),
            ),
        ]
        db.add_all(logs)
        print("Created sample audit logs")

    db.commit()
    print("Database seeding completed successfully.")


if __name__ == "__main__":
    db = SessionLocal()
    try:
        init_db(db)
    finally:
        db.close()
