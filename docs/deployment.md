# CloudDesk Deployment & Operations Guide

This guide covers deployment options for running CloudDesk locally, on bare-metal Linux/WSL environments, and via Docker Compose.

---

## 1. Docker Compose Deployment (Recommended)

Docker Compose coordinates the PostgreSQL database container, the FastAPI backend server, and the Nginx-hosted React frontend.

### Prerequisites
* Docker Desktop or Docker Engine + Docker Compose Plugin

### Step-by-Step Launch
1. Ensure `.env` is configured (or let Docker Compose use defaults from `docker-compose.yml`):
   ```bash
   cp .env.example .env
   ```
2. Build and start all containers:
   ```bash
   docker compose up --build -d
   ```
3. Verify container health:
   ```bash
   docker compose ps
   ```
4. Access platform components:
   * **Frontend UI**: `http://localhost`
   * **Backend REST Docs**: `http://localhost:8000/docs`
   * **PostgreSQL DB**: `localhost:5432`

---

## 2. Local Manual Deployment

### Backend Setup
1. Create and activate a Python virtual environment:
   ```bash
   cd backend
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # Linux/macOS:
   source venv/bin/activate
   ```
2. Install production dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Set environment variables in `.env`:
   ```ini
   DATABASE_URL="sqlite:///./clouddesk.db"
   SECRET_KEY="your_secure_256_bit_secret"
   STORAGE_BACKEND="local"
   ```
4. Initialize the database schema & seed credentials:
   ```bash
   python -m app.db.init_db
   ```
5. Run the ASGI server with Uvicorn:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
   ```

### Frontend Setup
1. Install Node.js dependencies:
   ```bash
   cd frontend
   npm ci
   ```
2. Build the optimized production bundle:
   ```bash
   npm run build
   ```
3. Serve the static `/dist` directory via Nginx, Caddy, or static host.

---

## 3. Database Migration with Alembic

When altering data models:
```bash
cd backend
# Generate auto-migration
alembic revision --autogenerate -m "describe_changes"

# Apply migrations
alembic upgrade head

# Rollback one version
alembic downgrade -1
```

---

## 4. Environment Variables Reference

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PROJECT_NAME` | `CloudDesk` | Application name in Swagger/OpenAPI |
| `APP_ENV` | `development` | Deployment environment |
| `DEBUG` | `True` | Debug mode toggle |
| `SECRET_KEY` | `...` | HMAC secret for signing JWTs |
| `DATABASE_URL` | `sqlite:///./clouddesk.db` | PostgreSQL or SQLite connection URI |
| `STORAGE_BACKEND` | `local` | `local` or `s3` |
| `UPLOAD_DIR` | `./uploads` | Local directory for document storage |
| `MAX_UPLOAD_SIZE_BYTES` | `10485760` | Max file upload limit (10MB) |
| `FIRST_SUPERUSER_EMAIL` | `admin@clouddesk.dev` | Initial admin account |
| `FIRST_SUPERUSER_PASSWORD` | `AdminPass123!` | Initial admin password |
