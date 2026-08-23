# CloudDesk – Secure Team & Document Management Platform

CloudDesk is an enterprise-grade SaaS platform built from scratch for secure team collaboration, role-based project and task management, access-controlled document repositories, and tamper-proof audit trails.

---

## Key Features

### 1. Robust Authentication & RBAC Authorization
* **Dual Roles**: `ADMIN` and `USER` with backend-enforced permissions.
* **Secure JWT**: Signed access tokens, bcrypt password hashing with strict complexity rules (8+ chars, uppercase, lowercase, digits, symbols).
* **Identity Management**: Admin user directory with account activation/deactivation toggles and role elevation.

### 2. Project Orchestration
* **Lifecycle Management**: Create, edit, search, filter, and archive project workspaces.
* **Team Roster**: Assign project members with scoped roles (`MEMBER`, `LEAD`).
* **Multi-tenant Visibility**: Standard users access only authorized projects; administrators maintain full visibility.

### 3. Task Management & Deliverables
* **Workflow Statuses**: `TODO`, `IN_PROGRESS`, `COMPLETED`.
* **Priority Matrices**: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
* **Telemetry Dashboard**: Visual KPIs for Total, Pending, In Progress, Completed, and Overdue tasks.
* **Assignment & Due Dates**: Granular tracking with timeline alerts.

### 4. Zero-Trust Document Vault
* **Supported Formats**: PDF, DOCX, TXT, PNG, JPG/JPEG.
* **File Armor**: MIME-type sniffing, extension validation, 10MB payload thresholds, path traversal sanitization, and UUID-randomized storage names.
* **Pluggable Storage Engine**: Modular `StorageService` interface allowing seamless transition from Local Storage to S3/Cloud without touching business logic.

### 5. Centralized Security Audit Logging
* **Activity Tracking**: Real-time logging of authentication events, user status changes, project modifications, task assignments, and document transactions.
* **Data Sanitization**: Automatic recursive stripping of sensitive parameters (passwords, tokens, API keys).
* **Admin Explorer**: Filtering by action, resource type, user ID, and date range with structured JSON detail inspection.

---

## Tech Stack & Ecosystem Alignment

CloudDesk is designed for modern cloud ecosystems (including **AWS + Docker + Python + TypeScript + React + GitHub Actions + Terraform**), with a clean architecture that runs **100% locally with zero required cloud dependencies**, yet is cloud-native and ready for AWS production deployment:

```text
                    CloudDesk
                       │
             ┌─────────┴─────────┐
             │                   │
       React + TypeScript     FastAPI
             │                   │
             └─────────┬─────────┘
                       │
                  PostgreSQL
                       │
             DocumentStorage Layer
              ├── LocalStorage  (Active Default: Zero-Cloud Local Mode)
              └── S3Storage     (AWS Cloud Mode: Set STORAGE_BACKEND=s3)
                       │
                    Docker
                       │
                GitHub Actions
                       │
               Terraform (AWS IaC)
```

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, React Router v6, TanStack Query, Axios, Tailwind CSS, Lucide Icons, Vitest, React Testing Library |
| **Backend** | Python 3.10+, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, PostgreSQL, SQLite (Dev fallback), Pytest |
| **Storage Engine** | Pluggable `StorageService` interface (`LocalStorage` default, `S3Storage` production ready) |
| **DevOps & IaC** | Docker, Docker Compose, Nginx, GitHub Actions CI/CD, Terraform (VPC, ECS Fargate, RDS PostgreSQL, S3) |

---

## Project Structure

```text
CloudDesk/
├── backend/
│   ├── alembic/              # Database migration scripts & env
│   ├── app/
│   │   ├── api/              # REST API v1 routers & dependencies
│   │   ├── core/             # Configuration, security, exceptions
│   │   ├── db/               # Engine, session, seed data initializer
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── schemas/          # Pydantic v2 schemas
│   │   ├── services/         # Business logic & storage layer
│   │   └── main.py           # FastAPI entrypoint & middleware
│   ├── tests/                # Pytest test suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/              # Axios API service integrations
│   │   ├── components/       # Common, layout, project, task, document UI
│   │   ├── context/          # Auth and Toast notification providers
│   │   ├── pages/            # Public, User Workspace, and Admin pages
│   │   ├── types/            # TypeScript interfaces
│   │   └── App.tsx           # React router routes & providers
│   ├── tests/                # Vitest & React Testing Library tests
│   ├── Dockerfile
│   └── package.json
├── docs/
│   ├── architecture.md       # Architectural blueprints & design patterns
│   ├── security.md           # Security model, RBAC matrix, & mitigations
│   └── deployment.md         # Production & Docker deployment guide
├── .github/workflows/ci.yml  # Automated CI/CD workflow
├── docker-compose.yml        # Multi-container orchestration
├── .env.example              # Environment variables template
├── .gitignore
├── LICENSE
└── README.md
```

---

## Quickstart & Local Development

### 1. Prerequisites
* **Python 3.10+**
* **Node.js 18+** & npm
* **Git**
* (Optional) **PostgreSQL** or Docker Desktop

### 2. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements-dev.txt

# Copy configuration (SQLite is default for immediate zero-config testing)
copy ..\.env.example .env

# Initialize database and seed sample data
python -m app.db.init_db

# Start FastAPI development server
uvicorn app.main:app --reload --port 8000
```
API Documentation will be live at: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup
```bash
# In a new terminal, navigate to frontend directory
cd frontend

# Install Node modules
npm install

# Start Vite dev server
npm run dev
```
Frontend Web Application will be live at: `http://localhost:5173`

---

## Default Seed Credentials

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@clouddesk.dev` | `AdminPass123!` | Full control over users, projects, tasks, documents, audit logs, and stats |
| **USER** | `alice@clouddesk.dev` | `UserPass123!` | Access to assigned projects ("Cloud Infrastructure", "Security Architecture") |
| **USER** | `bob@clouddesk.dev` | `UserPass123!` | Access to assigned projects & tasks |

---

## Docker Setup

Run the complete multi-tier application stack with a single command:

```bash
docker compose up --build
```

* **Frontend**: `http://localhost` (or `http://localhost:80`)
* **Backend API**: `http://localhost:8000/docs`
* **PostgreSQL Database**: Port `5432` with persistent data volume `pgdata`

To shut down:
```bash
docker compose down -v
```

---

## Testing & Quality Assurance

### Run Backend Tests (Pytest)
```bash
cd backend
pytest -v
```

### Run Frontend Tests (Vitest)
```bash
cd frontend
npm test
```

### Run Type Checking & Build
```bash
cd frontend
npm run build
```

---

## CI/CD Pipeline

The included GitHub Actions workflow (`.github/workflows/ci.yml`) executes on every push and pull request:
1. Python dependencies installation & caching
2. Ruff code formatting and linting
3. Pytest backend test execution
4. Node.js environment setup & npm dependency caching
5. Vitest frontend component test execution
6. Vite production build verification
7. Docker image build verification for both backend and frontend images

---

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.
