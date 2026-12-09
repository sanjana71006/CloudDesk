# CloudDesk Deployment & Operations Guide

This guide covers deploying CloudDesk on **Render (1-Click Blueprint)**, **Vercel + Render/Railway**, **Docker Compose**, **Local Manual Setup**, and **AWS ECS/RDS/S3 via Terraform**.

---

## 1. One-Click Cloud Deployment on Render (Recommended Free/PaaS)

CloudDesk includes a pre-configured [`render.yaml`](../render.yaml) Blueprint that provisions:
1. Managed PostgreSQL (`clouddesk-db`)
2. FastAPI Backend (`clouddesk-backend`) with automatic `alembic upgrade head` migrations & initial seed data
3. React + Vite Static Frontend (`clouddesk-frontend`) with SPA rewrites and automatic `VITE_API_BASE_URL` wiring

### Steps:
1. Push your code to GitHub (already done at `https://github.com/sanjana71006/CloudDesk`).
2. Log in to [Render](https://dashboard.render.com) and click **New + -> Blueprint**.
3. Connect the `sanjana71006/CloudDesk` repository.
4. Render automatically detects `render.yaml` and creates all 3 resources. Click **Apply**.
5. Once live, open your `clouddesk-frontend` URL and sign in using the seeded demo accounts (e.g. `admin@clouddesk.dev` / `AdminPass123!`).

> **Note:** Render's free PostgreSQL and local filesystem storage reset if ephemeral disks restart. For persistent cloud document storage in production, configure `STORAGE_BACKEND=s3` with `AWS_S3_BUCKET`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, and `AWS_SECRET_ACCESS_KEY`.

---

## 2. Split Deployment: Vercel (Frontend) + Render / Railway (Backend)

### Backend (Render or Railway)
* **Root Directory**: `backend`
* **Build Command**: `pip install -r requirements.txt`
* **Start Command**: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
* **Environment Variables**:
  * `DATABASE_URL`: PostgreSQL connection string
  * `SECRET_KEY`: Random 32+ byte hex secret
  * `APP_ENV`: `production`
  * `DEBUG`: `False`
  * `FRONTEND_URL`: `https://your-app.vercel.app` (or set `BACKEND_CORS_ORIGINS`)

### Frontend (Vercel)
* **Root Directory**: `frontend`
* **Framework Preset**: `Vite` (SPA routing is pre-configured in `frontend/vercel.json`)
* **Environment Variable**:
  * `VITE_API_BASE_URL`: `https://your-backend-url.onrender.com/api/v1`

---

## 3. Docker Compose Deployment (Local / VPS)

Docker Compose coordinates the PostgreSQL database container, the FastAPI backend server, and the Nginx-hosted React frontend.

### Prerequisites
* Docker Desktop or Docker Engine + Docker Compose Plugin

### Step-by-Step Launch
1. Optional: customize environment variables by copying `.env.example` to `.env`:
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

## 4. Local Manual Deployment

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
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Set environment variables in `.env`:
   ```ini
   DATABASE_URL="sqlite:///./clouddesk.db"
   SECRET_KEY="your_secure_256_bit_secret"
   STORAGE_BACKEND="local"
   ```
4. Run database migrations & seed credentials:
   ```bash
   alembic upgrade head
   python -m app.db.init_db
   ```
5. Run the ASGI server with Uvicorn:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000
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
3. Serve the static `/dist` directory via Nginx, Caddy, or a static host.

---

## 5. AWS Production Deployment (Terraform IaC)

For AWS production infrastructure (VPC, ECS Fargate, RDS PostgreSQL, ALB, IAM, S3):
```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
# Update secrets & ECR container images in terraform.tfvars
terraform init
terraform plan
terraform apply
```

---

## 6. Environment Variables Reference

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PROJECT_NAME` | `CloudDesk` | Application name in Swagger/OpenAPI |
| `APP_ENV` | `development` | Deployment environment |
| `DEBUG` | `True` | Debug mode toggle |
| `SEED_ON_STARTUP` | `True` | Seed initial demo users/projects if DB is empty |
| `SECRET_KEY` | `...` | HMAC secret for signing JWTs |
| `DATABASE_URL` | `sqlite:///./clouddesk.db` | PostgreSQL or SQLite connection URI |
| `FRONTEND_URL` | `None` | Optional single allowed CORS frontend URL |
| `BACKEND_CORS_ORIGINS` | `["http://localhost:5173", ...]` | Allowed CORS origins list or comma-separated string |
| `BACKEND_CORS_ORIGIN_REGEX` | `None` | Optional regex for preview/wildcard CORS origins |
| `STORAGE_BACKEND` | `local` | `local` or `s3` |
| `UPLOAD_DIR` | `./uploads` | Local directory for document storage |
| `MAX_UPLOAD_SIZE_BYTES` | `10485760` | Max file upload limit (10MB) |
| `FIRST_SUPERUSER_EMAIL` | `admin@clouddesk.dev` | Initial admin account |
| `FIRST_SUPERUSER_PASSWORD` | `AdminPass123!` | Initial admin password |
