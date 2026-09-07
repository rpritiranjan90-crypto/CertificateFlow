# CertificateFlow 🎓

> **A simple, professional, secure, and genuinely usable Certificate Generator & Bulk Mailer.**  
> Designed for colleges, teachers, student hackathons, training institutes, and event organizers.

---

## 🌟 Overview

**CertificateFlow** makes certificate generation and bulk emailing feel as effortless as uploading a file, designing on an interactive canvas, reviewing live results, and pressing send.

### The Core Promise:
1. **Upload Template** -> Drag-and-drop PNG/JPG certificate background.
2. **Upload Excel / CSV** -> Auto-detect columns and validate recipient data.
3. **Design Certificate** -> Place dynamic variables (`{{name}}`, `{{course}}`) and verification QR codes.
4. **Preview & Test** -> Live preview real records and send 1 test email to self.
5. **Generate & Bulk Email** -> Asynchronous high-res PNG/PDF generation and SMTP delivery with live progress tracking.
6. **Verify Publicly** -> Standalone public verification page for QR codes and certificate IDs.
7. **Analyze & Export** -> Real-time operational dashboard, time-series volume trends, and streaming sanitized CSV reporting.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Material UI (MUI), React Router, Fabric.js |
| **Backend API** | FastAPI (Python 3.13), Pydantic v2, SQLAlchemy 2.0 (Async), Alembic |
| **Database & Broker** | PostgreSQL 16 (Relational), Redis 7 (Broker & Sliding-Window Rate Limiting) |
| **Graphics & Crypto** | Pillow, ReportLab, Qrcode, Argon2id, Fernet (AES-GCM), PyJWT |
| **Deployment & CI/CD** | Docker Multi-Stage Builds, Nginx Reverse Proxy, Docker Compose, GitHub Actions |

---

## 📁 Repository Structure

```
CertificateFlow/
├── backend/                  # FastAPI REST API & Worker Engine
│   ├── app/
│   │   ├── api/              # API Routers (/api/v1/auth, /projects, /verify, /analytics, /health)
│   │   ├── core/             # Config, Database, Redis, Logging, Security, Middleware, Startup
│   │   ├── models/           # SQLAlchemy Async ORM Models
│   │   ├── schemas/          # Strict Pydantic v2 Validation Schemas
│   │   ├── services/         # Domain Services (Rendering, Verification, Email, Analytics, CSV)
│   │   └── main.py           # FastAPI Application Entrypoint
│   ├── tests/                # Pytest Test Suites (Functional, Security & Health Tests)
│   ├── Dockerfile            # Non-root Python 3.13-slim Container
│   ├── alembic.ini           # Alembic Database Migration Configuration
│   └── requirements.txt      # Pinned backend dependencies
│
├── frontend/                 # React 18 + TypeScript + Vite SPA
│   ├── src/
│   │   ├── app/              # App Router, Layout, MUI Theme, AuthContext
│   │   ├── components/       # Layout & System Components (Navbar, ErrorBoundary)
│   │   ├── features/         # Feature Modules (Dashboard, Designer, Datasets, Analytics)
│   │   ├── services/         # Resilient API Clients (Auth, Templates, Datasets, Analytics)
│   │   └── main.tsx          # React Root Mount
│   ├── Dockerfile            # Multi-Stage Nginx Container
│   ├── package.json          # Pinned frontend dependencies
│   └── vite.config.ts        # Vite configuration & manual vendor chunking
│
├── docker/
│   └── nginx/
│       └── nginx.conf        # Production Reverse Proxy with Gzip & Security
│
├── .github/
│   └── workflows/
│       └── ci.yml            # Automated Backend Pytest, Frontend Build & Security Audits
│
├── docs/                     # Production Architecture & Runbooks
│   ├── DEPLOYMENT.md         # Step-by-Step Production Deployment Guide
│   ├── OPERATIONS.md         # Operations Runbook & Disaster Recovery Plan
│   ├── PRODUCTION_CHECKLIST.md# Production Readiness Audit Checklist
│   ├── SECURITY.md           # Security Policy & Standards
│   ├── DATABASE_SCHEMA.md    # Relational Database Schema
│   └── PRD.md & TRD.md       # Product & Technical Requirement Documents
│
├── docker-compose.yml        # Development Stack (PostgreSQL & Redis)
├── docker-compose.prod.yml   # Full Production Stack (PostgreSQL, Redis, Backend, Nginx/Frontend)
├── .env.example              # Safe Configuration Template
└── README.md
```

---

## 🚀 Getting Started

### 1. Local Development Stack
```bash
# 1. Start database and cache services
docker compose up -d

# 2. Run backend (in virtual environment)
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# 3. Run frontend (in separate terminal)
cd frontend
npm install
npm run dev
```

### 2. Full Production Docker Deployment
```bash
# Copy and configure production secrets
cp .env.example .env

# Apply database migrations
docker compose -f docker-compose.prod.yml run --rm backend alembic upgrade head

# Start all production containers (PostgreSQL, Redis, FastAPI, Nginx)
docker compose -f docker-compose.prod.yml up -d --build
```

---

## 🧪 Automated Testing & Quality

Run the backend test suite:
```bash
cd backend
pytest -v
```
Run frontend typecheck and production bundling:
```bash
cd frontend
npm run build
```

---

## 📅 Roadmap & Milestones

- [x] **Phase 0: Planning & Guardrails** *(Completed)*
- [x] **Phase 1: Foundation & Application Shell** *(Completed)*
- [x] **Phase 2: Authentication & Project Management** *(Completed & Verified)*
- [x] **Phase 3: Certificate Template & Visual Canvas Designer** *(Completed & Verified)*
- [x] **Phase 4: Excel/CSV Ingestion & Validation Engine** *(Completed & Verified)*
- [x] **Phase 5: High-Res Certificate Generation (PNG/PDF/QR)** *(Completed & Verified)*
- [x] **Phase 6: SMTP Email Workflow, Queue & Retries** *(Completed & Verified)*
- [x] **Phase 7: Public QR Verification & Certificate Lifecycle** *(Completed & Verified)*
- [x] **Phase 8: Analytics, Operational Dashboard & CSV Reporting** *(Completed & Verified)*
- [x] **Phase 9: Production Hardening, Reliability & Security** *(Completed & Verified)*
- [x] **Phase 10: Production Deployment, CI/CD, Observability & Final Release** *(Completed & Verified)*

---

## 🔒 Security Principles

- **Argon2id** password hashing (`argon2-cffi`).
- **HttpOnly, SameSite, Secure** cookie refresh token architecture (no long-lived tokens in localStorage).
- **Active server-side session revocation** on logout.
- **Sliding-window rate limiting** with `Retry-After` headers on auth and sensitive endpoints.
- **Strict multi-tenant resource ownership isolation** on all project and report export endpoints (IDOR/BOLA protected).
- **Cryptographic Verification**: SHA-256 token hashing with `hmac.compare_digest` constant-time evaluation to prevent timing attacks.
- **Strict Data Minimization**: Public verification and CSV report exports return only approved safe operational fields; zero internal storage paths, user secrets, password hashes, or SMTP credentials are ever leaked.
- **CSV Formula Injection Sanitization**: All user-supplied string cells beginning with `=`, `+`, `-`, `@`, `\t`, `\r` are prefixed with `'` to prevent Excel/Calc command execution.
- **Centralized Exception Handlers**: Map all unhandled exceptions and database errors to structured JSON errors with a correlation `X-Request-ID`; zero internal traces or credentials exposed.
- **Request ID Tracing**: Injects and correlates `X-Request-ID` across all backend responses and structured log entries.
- **Security Response Headers**: Enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Startup Guardrails**: Fails fast in production if `SECRET_KEY` or `ENCRYPTION_KEY` are default/missing, `DEBUG=True`, or CORS is open to wildcards with credentials.
- **Non-Root Containers**: Backend container runs as an unprivileged user (`appuser` UID 10001).
- **Safe path construction** preventing directory traversal attacks.
