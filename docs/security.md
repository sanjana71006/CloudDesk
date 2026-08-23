# CloudDesk Security Architecture & Policy

CloudDesk is built with security as a first-class design requirement. This document outlines the defense-in-depth principles, authorization matrix, data validation mechanisms, and threat mitigation strategies.

---

## 1. Role-Based Access Control (RBAC) Matrix

| Action / Capability | ADMIN | Project Creator / Lead | Project Member | Non-Member / Unassigned |
| :--- | :---: | :---: | :---: | :---: |
| **Authenticate (Login/Register)** | Yes | Yes | Yes | Yes |
| **Update Own Profile / Password** | Yes | Yes | Yes | Yes |
| **View System Audit Logs** | **Yes** | No | No | No |
| **Manage Users (Status/Role)** | **Yes** | No | No | No |
| **View System Statistics** | **Yes** | No | No | No |
| **Create New Project** | Yes | Yes | Yes | Yes |
| **View Project Workspace** | **All** | **Owned** | **Joined** | No (403) |
| **Edit Project Meta / Archive** | Yes | Yes | No | No (403) |
| **Add / Remove Project Members** | Yes | Yes | No | No (403) |
| **Create Task in Project** | Yes | Yes | Yes | No (403) |
| **Update Task (Title/Priority)** | Yes | Yes | Yes (Assignee/Member) | No (403) |
| **Delete Task** | Yes | Yes (Creator/Lead) | No | No (403) |
| **Upload Document to Project** | Yes | Yes | Yes | No (403) |
| **Download Project Document** | Yes | Yes | Yes | No (403) |
| **Delete Project Document** | Yes | Yes (Uploader/Lead) | No | No (403) |

---

## 2. Authentication & Credential Storage

1. **Password Hashing**: Cryptographic password hashing using standard bcrypt with automatic salting.
2. **Password Complexity**: Enforced at the schema and validation layers:
   - Minimum 8 characters
   - At least 1 uppercase letter
   - At least 1 lowercase letter
   - At least 1 numeric digit
   - At least 1 special character (`!@#$%^&*...`)
3. **JSON Web Tokens (JWT)**:
   - Signed using `HS256` with a configurable 256-bit secret.
   - Access tokens have standard expiration timestamps.
   - Bearer tokens are validated per-request by FastAPI dependency injection.

---

## 3. Document Vault & File Security

1. **Path Traversal Defense**:
   - Original filenames are stripped of directories and path separators (`os.path.basename`).
   - Stored filenames use securely generated UUIDv4 tokens (`<uuid4>.<extension>`).
   - Resolved storage paths are verified to strictly reside within the configured root upload directory:
     ```python
     if not resolved_path.startswith(self.base_dir):
         raise ValueError("Path traversal detected")
     ```
2. **File Size & Type Constraints**:
   - Maximum upload limit set to 10 MB.
   - Strict allowed extension whitelist (`.pdf`, `.docx`, `.txt`, `.png`, `.jpg`, `.jpeg`).
   - MIME-type inspection rejecting unapproved or executable binaries.

---

## 4. Centralized Audit Logging & Sanitization

1. **Sanitization Filter**:
   - A recursive sanitizer automatically excludes sensitive keys before storing payload snapshots:
     - `password`, `hashed_password`, `current_password`, `new_password`
     - `token`, `access_token`, `secret`, `authorization`, `credentials`
2. **Audited Events**:
   - Authentication (Login success/failure, Logout, Registration)
   - Identity administration (User creation, activation, deactivation, role alterations)
   - Workspaces (Project creation, updates, archival, member additions/removals)
   - Deliverables (Task creation, updates, status changes, deletion)
   - Documents (Upload, download, deletion)

---

## 5. Network & API Protections

1. **SQL Injection Resistance**: All database queries are executed via SQLAlchemy 2.0 ORM with parameterized statements.
2. **CORS Configuration**: Restricts API consumption to trusted frontend origins.
3. **Defense Against Mass Assignment**: Pydantic input schemas strictly filter allowed client-submitted fields.
