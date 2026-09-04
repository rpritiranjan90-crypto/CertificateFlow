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
**Tests executed (21 passing suites):**
- Root health check (`GET /health`)
- API v1 health check (`GET /api/v1/health`)
- CORS allowed headers verification
- Zero-leak logging filter verification (redaction of passwords, tokens, and secrets)
- Argon2id user registration, duplicate prevention, and password verification
- HttpOnly refresh token rotation & server-side session revocation on logout
- Sliding-window rate limiting on sensitive authentication routes
- Strict cross-user project IDOR/BOLA multi-tenant isolation
- Project cascade deletion verification
- Template CRUD lifecycle, field synchronization, and canvas configuration
- Secure background image upload, MIME & magic bytes verification, format enforcement (PNG, JPEG, WebP)
- Template security: path traversal protection, oversized dimension rejection (>5000px), and template cross-user IDOR isolation

---

## 📅 Roadmap & Milestones

- [x] **Phase 0: Planning & Guardrails** *(Completed)*
- [x] **Phase 1: Foundation & Application Shell** *(Completed)*
- [x] **Phase 2: Authentication & Project Management** *(Completed & Verified)*
- [x] **Phase 3: Certificate Template & Visual Canvas Designer** *(Completed & Verified)*
- [ ] **Phase 4: Excel/CSV Ingestion & Validation Engine**
- [ ] **Phase 5: High-Res Certificate Generation (PNG/PDF/QR)**
- [ ] **Phase 6: SMTP Email Workflow, Queue & Retries**
- [ ] **Phase 7: Public QR Verification & Campaign History**
- [ ] **Phase 8: Security Hardening, Testing & Documentation**
- [ ] **Phase 9: Optional AI Helpers (Email Draft & Auto-Mapping)**

---

## 🔒 Security Principles

- **Argon2id** password hashing (`argon2-cffi`).
- **HttpOnly, SameSite** cookie refresh token architecture (no long-lived tokens in localStorage).
- **Active server-side session revocation** on logout.
- **Authentication rate limiting** to prevent brute force.
- **Strict multi-tenant resource ownership isolation** on all project endpoints (IDOR/BOLA protected).
- Zero plaintext secrets in version control, logs, or client responses.
- Safe path construction preventing directory traversal attacks.
