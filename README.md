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

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Material UI (MUI), React Router |
| **Backend API** | FastAPI (Python 3.11+), Pydantic v2, SQLAlchemy 2.0 (Async) |
| **Database & ORM** | PostgreSQL 16+, SQLAlchemy 2.0 (Async) |
| **Task Queue & Broker**| Redis 7 |
| **Security & Logging**| Argon2id Hashing, JWT, Zero-Leak Logging Filter, Safe CORS |
| **Infrastructure** | Docker Compose (PostgreSQL 16 & Redis 7) |

---

## 📁 Repository Structure

```
MINOR PROJECT 2/
├── backend/                  # FastAPI REST API & Worker
│   ├── app/
│   │   ├── api/              # API Routers (/api/v1/health)
│   │   ├── core/             # Config, Database, Redis, Logging, Security
│   │   ├── models/           # SQLAlchemy Models (Phase 2+)
│   │   ├── schemas/          # Pydantic Schemas (Health, Auth, etc.)
│   │   ├── services/         # Business Logic
│   │   ├── workers/          # Background Task Worker
│   │   ├── utils/            # Helper utilities
│   │   └── main.py           # FastAPI Application Entrypoint
│   ├── tests/                # Pytest Test Suites (test_health.py)
│   ├── requirements.txt      # Pinned backend dependencies
│   └── .env                  # Local backend environment variables
│
├── frontend/                 # React 18 + TypeScript + Vite SPA
│   ├── src/
│   │   ├── app/              # App Router, Layout, MUI Theme
│   │   ├── components/       # Layout components (Navbar, Footer, AppLayout)
│   │   ├── features/         # Feature Modules (HomePage)
│   │   ├── main.tsx          # React Root Mount
│   │   └── index.css         # Tailwind & Inter Typography
│   ├── package.json          # Pinned frontend dependencies
│   ├── vite.config.ts        # Vite configuration & backend proxy
│   └── tailwind.config.js    # Tailwind color & font tokens
│
├── docs/                     # Comprehensive Architecture Documentation
│   ├── PRD.md                # Product Requirements Document
│   ├── TRD.md                # Technical Requirements Document
│   ├── APP_FLOW.md           # Screen-by-Screen User Journey
│   ├── UI_UX.md              # UI Design System & Guidelines
│   ├── DATABASE_SCHEMA.md    # PostgreSQL Relational Schema
│   ├── IMPLEMENTATION_PLAN.md# 10-Phase Roadmap & Definitions of Done
│   ├── SECURITY.md           # Security Policy & Standards
│   └── TEST_PLAN.md          # Automated & Manual Test Suites
│
├── infrastructure/           # Infrastructure files
│   └── docker-compose.yml    # PostgreSQL & Redis Compose specification
│
├── docker-compose.yml        # Root Docker Compose
├── .env.example              # Safe Configuration Template
├── .env                      # Root environment configuration
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- **Node.js** 18+ & `npm`
- **Python** 3.11+
- **Docker Desktop** (for PostgreSQL & Redis) OR local PostgreSQL/Redis instances

---

### 1. Infrastructure Setup (PostgreSQL & Redis)
Start the PostgreSQL and Redis containers with persistent volumes:
```bash
docker compose up -d
```
*Note: To stop containers later, run `docker compose down`.*

---

### 2. Backend Setup & Startup
```bash
cd backend

# Create & activate Python virtual environment
python -m venv venv

# On Windows (PowerShell):
.\venv\Scripts\activate
# On Linux / macOS:
source venv/bin/activate

# Install pinned dependencies
pip install -r requirements.txt

# Run backend test suite
pytest -v

# Start FastAPI development server
uvicorn app.main:app --reload --port 8000
```
- **API Server:** `http://localhost:8000`
- **Interactive OpenAPI / Swagger Docs:** `http://localhost:8000/docs`
- **Health Check Endpoint:** `http://localhost:8000/api/v1/health`

---

### 3. Frontend Setup & Startup
```bash
cd frontend

# Install dependencies
npm install

# Build check
npm run build

# Start Vite dev server
npm run dev
```
- **Frontend Web UI:** `http://localhost:5173`

---

## 🧪 Running Automated Tests

### Backend Tests (Pytest)
```bash
cd backend
.\venv\Scripts\pytest -v
```
**Tests executed (58 passing test cases across 16 test suites):**
- Root health check (`GET /health`) & API v1 health check (`GET /api/v1/health`)
- CORS allowed headers verification & Zero-leak logging filter (redaction of passwords, tokens, SMTP credentials)
- Argon2id user registration, duplicate prevention, and password verification
- HttpOnly refresh token rotation & server-side session revocation on logout
- Sliding-window rate limiting on sensitive authentication & public verification routes
- Strict cross-user project IDOR/BOLA multi-tenant isolation & Project cascade deletion
- Template CRUD lifecycle, field synchronization, and canvas configuration
- Secure background image upload, MIME & magic bytes verification, format enforcement (PNG, JPEG, WebP)
- Template security: path traversal protection, oversized dimension rejection (>5000px), template IDOR isolation
- Dataset ingestion (CSV/XLSX), auto-header detection, column mapping, and field validation
- Dataset security: extension whitelisting, corrupted file rejection, file size limits, cross-user dataset IDOR
- Asynchronous high-resolution certificate generation (PNG & PDF) with dynamic field positioning and canvas scaling
- Certificate security: format validation, cross-user certificate IDOR, cross-project resource mismatch protection
- SMTP Provider configuration with encrypted credentials and safe masked retrieval
- Email campaign execution, template variable interpolation, attachment delivery, and error isolation
- Email delivery security: header injection rejection, invalid email handling, cross-user campaign IDOR
- Cryptographic certificate verification: SHA-256 token hashing, high-entropy codes (`CF-XXXXXXXXXXXXXXXX`), constant-time hash comparison
- Public verification portal (`/verify/:code`) with strict data minimization (zero internal DB/user/dataset/credential leakage)
- Dynamic QR code rendering engine embedded dynamically into generated certificate artifacts
- Certificate lifecycle management: active revocation with reason, restoration, and paginated verification audit logs
- Comprehensive operational dashboard (`/dashboard`) with real-time KPI metrics, time-series volume trends, and system-wide activity feeds
- Project-scoped analytics (`/projects/:projectId/analytics`) with delivery rates, verification ratios, and status breakdown charts
- Zero-dependency lightweight SVG chart suite (Area Trend Charts, Status Breakdown Donuts, Metric Progress Bars)
- Streaming CSV report exports (Certificates, Email Deliveries, Verification Logs) with date-range filters and CSV formula injection defense
- Production configuration validation with fail-fast startup checks for production secrets and CORS rules
- Request ID correlation middleware (`X-Request-ID`) with execution timing across all requests
- Security response headers suite (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, `HSTS`)
- Centralized exception handling masking internal stack traces, SQL queries, and database errors
- Liveness (`/api/v1/health/live`) and Readiness (`/api/v1/health/ready`) probes with non-leaking diagnostics
- Frontend React Error Boundary with safe state recovery and normalized status-specific API error handling
- Operations runbook ([`docs/OPERATIONS.md`](file:///c:/Users/rprit/Documents/MINOR%20PROJECT%202/docs/OPERATIONS.md)) and deployment checklist ([`docs/PRODUCTION_CHECKLIST.md`](file:///c:/Users/rprit/Documents/MINOR%20PROJECT%202/docs/PRODUCTION_CHECKLIST.md))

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
- **Safe path construction** preventing directory traversal attacks.
