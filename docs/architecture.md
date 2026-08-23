# CloudDesk System Architecture

This document provides a detailed overview of the system design, layered architecture, data models, and component interactions in CloudDesk.

---

## 1. High-Level Architecture Overview

CloudDesk is structured as a decoupled multi-tier system with client-side rendering (SPA), an asynchronous REST API backend, a relational database persistence layer, and a pluggable document storage subsystem.

```
┌────────────────────────────────────────────────────────┐
│               Frontend Single Page App                │
│    (React 18 + TypeScript + Vite + Tailwind CSS)       │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP/REST (JSON & Multi-part)
                           ▼
┌────────────────────────────────────────────────────────┐
│                  FastAPI Backend Server                │
│  ├── Security & JWT Authentication Layer               │
│  ├── Role-Based Access Control (RBAC) Enforcers        │
│  ├── REST API Endpoints (/api/v1)                      │
│  ├── Service Layer & Audit Interceptors                │
│  └── Pluggable Storage Service Layer                   │
└──────────────┬──────────────────────────┬──────────────┘
               │ SQLAlchemy 2.0 ORM       │ File Stream
               ▼                          ▼
┌───────────────────────────┐  ┌─────────────────────────┐
│     PostgreSQL / SQLite   │  │   Document Storage      │
│  (Relational Database)    │  │  (Local FS / S3 Bucket) │
└───────────────────────────┘  └─────────────────────────┘
```

---

## 2. Backend Design Patterns

### Modular Layered Separation
* **Routers (`app/api/v1/endpoints/`)**: Responsible solely for request parameter parsing, dependency resolution, and response serialization.
* **Services (`app/services/`)**: Contain domain business rules, cross-entity transactional logic, and authorization guardrails.
* **Models (`app/models/`)**: SQLAlchemy declarative models enforcing database integrity, foreign keys, cascades, and indices.
* **Schemas (`app/schemas/`)**: Pydantic v2 data transfer objects (DTOs) providing strict runtime schema validation and serialization.

### Pluggable Document Storage Pattern
The storage subsystem implements a clean Strategy design pattern, decoupling domain controllers and database models from physical file persistence:

```
                  DocumentStorage Interface
                             │
             ┌───────────────┴───────────────┐
             │                               │
    LocalStorageService              S3StorageService
      (Active Default)              (AWS Production)
             │                               │
     Local File System                 Amazon S3 / KMS
  • UUID Path Sanitization       • Server-Side Encryption (AES256/KMS)
  • Boundary Bounds Check        • Pre-Signed Download URLs
  • Zero Cloud Dependencies      • Bucket Lifecycle & Versioning
```

To switch from Local Storage to Amazon S3:
```ini
STORAGE_BACKEND="s3"
AWS_S3_BUCKET="your-production-bucket-name"
AWS_REGION="ap-northeast-1"
```
No changes to application routes, schemas, or database records are required.

---

## 3. Terraform Infrastructure Architecture (AWS Production)

The `terraform/` directory contains modular Infrastructure as Code (IaC) provisioning:
* **VPC & Networking (`vpc.tf`)**: Multi-AZ VPC with Public Subnets (ALB & NAT Gateway), Private App Subnets (ECS Fargate), and Isolated DB Subnets (RDS PostgreSQL).
* **Security Isolation (`security_groups.tf`)**: Least-privilege firewall rules restricting RDS access solely to ECS tasks, and ECS tasks solely to the ALB.
* **Document Vault Storage (`s3.tf`)**: Zero-trust S3 bucket with default AES256 server-side encryption, versioning, CORS rules, and Block Public Access enabled.
* **Database (`rds.tf`)**: Managed AWS RDS PostgreSQL 16 instance with automated snapshots, storage encryption, and SSL enforcement.
* **Container Compute (`ecs.tf` & `alb.tf`)**: Serverless AWS ECS Fargate cluster with Application Load Balancer path routing (`/api/*` and `/docs` -> FastAPI backend, `/` -> React Nginx frontend).
* **IAM Governance (`iam.tf`)**: Scoped IAM execution and task roles granting S3 and CloudWatch access strictly to necessary resources.

```
 ┌───────────────┐           1:N           ┌──────────────────┐
 │     users     ├─────────────────────────►   project_members│
 └───┬───────┬───┘                         └─────────┬────────┘
     │       │                                       │
     │ 1:N   │ 1:N                                   │ N:1
     │       │                                       │
     │       ▼                                       ▼
     │  ┌───────────────┐           1:N           ┌──────────────────┐
     │  │  audit_logs   │           ┌─────────────►     projects     │
     │  └───────────────┘           │             └───┬──────────┬───┘
     │                              │                 │          │
     ▼                              │ 1:N             │ 1:N      │ 1:N
┌───────────────┐                   │                 │          │
│   documents   ◄───────────────────┘                 │          │
└───────────────┘                                     │          │
     ▲                                                ▼          │
     │ 1:N                                      ┌───────────┐    │
     └──────────────────────────────────────────┤   tasks   ◄────┘
                                                └───────────┘
```

### Table Specifications:
1. **`users`**: Platform identity accounts with hashed credentials, roles (`ADMIN`, `USER`), and active flags.
2. **`projects`**: Top-level collaboration spaces with lifecycle status (`ACTIVE`, `COMPLETED`, `ARCHIVED`).
3. **`project_members`**: Join table binding users to projects with roles (`MEMBER`, `LEAD`).
4. **`tasks`**: Actionable work units associated with projects, assignees, priorities, and statuses.
5. **`documents`**: Metadata for uploaded assets (file size, mime type, hashed filename, project ID).
6. **`audit_logs`**: Append-only log recording actions, users, timestamps, IP addresses, and sanitized details.

---

## 4. Frontend Architecture

* **State & Data Fetching**: TanStack Query (React Query) manages server-state caching and synchronization.
* **Authentication Context**: `AuthContext` provides global user state, token persistence in localStorage, and authorization helper predicates (`isAdmin`).
* **Route Protection**: `ProtectedRoute` intercepts unauthorized access attempts and handles role-restricted routes.
* **Toast Notification Engine**: `ToastContext` delivers responsive feedback for API errors and action confirmations.
