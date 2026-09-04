# Implementation Plan (IMPLEMENTATION_PLAN.md)

**Project Name:** CertificateFlow  
**Strategy:** Strict Phase-by-Phase Construction with Automated Verification & Quality Gates  
**Version:** 1.0.0  
**Date:** September 4, 2026  

---

## 1. Phase Overview & Progression Gate

```
[Phase 0: Planning & Guardrails] -> (Complete)
       |
       v
[Phase 1: Foundation (FastAPI + React/Vite + DB + Docker)]
       |
       v
[Phase 2: Authentication & Project Management]
       |
       v
[Phase 3: Certificate Template & Canvas Designer]
       |
       v
[Phase 4: Excel/CSV Ingestion & Validation Engine]
       |
       v
[Phase 5: High-Res Certificate Generation (PNG/PDF/QR)]
       |
       v
[Phase 6: SMTP Email Workflow, Queue & Retries]
       |
       v
[Phase 7: Public QR Verification & Campaign History]
       |
       v
[Phase 8: Security Hardening, Automated Tests & Deployment]
       |
       v
[Phase 9: Optional AI Assistance (Email Draft & Auto-Mapping)]
```

> [!IMPORTANT]
> **Strict Gate Rule:** Never begin a phase until the preceding phase meets its exact Definition of Done and passes verification checks.

---

## 2. Phase-by-Phase Breakdown

---

### Phase 0: Planning & Guardrails
- **Objective:** Freeze project requirements, technical architecture, database design, UI/UX specifications, security model, and developer tooling.
- **Deliverables:**
  - `docs/PRD.md`
  - `docs/TRD.md`
  - `docs/APP_FLOW.md`
  - `docs/UI_UX.md`
  - `docs/DATABASE_SCHEMA.md`
  - `docs/IMPLEMENTATION_PLAN.md`
  - `docs/SECURITY.md`
  - `docs/TEST_PLAN.md`
  - `README.md`
  - `.env.example`
  - `.gitignore`
- **Definition of Done:** Complete documentation suite exists with zero ambiguity; scope is constrained strictly to college-project boundaries. No application feature code written yet.

---

### Phase 1: Foundation & Application Shell
- **Objective:** Establish the foundational infrastructure: React + TypeScript + Vite frontend, FastAPI backend, PostgreSQL database, Alembic migrations, base application layout, health-check endpoints, and Docker Compose configuration.
- **Key Tasks:**
  - Initialize `backend/` structure with FastAPI, CORS middleware, error handlers, and config management (`pydantic-settings`).
  - Configure SQLAlchemy async engine and base Alembic migration environment.
  - Create `/api/v1/health` endpoint returning database and system status.
  - Initialize `frontend/` with Vite + React + TypeScript + Tailwind CSS + MUI theme provider.
  - Create base application layout shell with navbar and theme styling.
  - Create `docker-compose.yml` for local PostgreSQL and Redis services.
- **Verification & Definition of Done:**
  - `docker-compose up` starts PostgreSQL and Redis successfully.
  - Backend starts and `/api/v1/health` returns HTTP 200 with database connectivity confirmed.
  - Frontend starts on `localhost:5173` and renders the branded layout shell.

---

### Phase 2: Authentication & Project Management
- **Objective:** Implement secure user authentication and project workspace CRUD with strict tenant isolation.
- **Key Tasks:**
  - Backend: User registration, login with Argon2id password hashing, JWT creation/validation, and auth dependency (`get_current_user`).
  - Backend: Project CRUD endpoints (`GET/POST /api/v1/projects`, `GET/PUT/DELETE /api/v1/projects/{id}`). Enforce ownership on all queries.
  - Frontend: Auth pages (`/login`, `/register`), auth context, protected route guard.
  - Frontend: Dashboard (`/dashboard`) displaying project cards grid, "+ New Project" modal, and project actions (delete, open, rename).
  - Tests: Pytest unit tests for password hashing, registration, login, and cross-user project isolation.
- **Verification & Definition of Done:**
  - User can register, login, create projects, rename, and delete projects.
  - User B receives HTTP 404 / 403 when attempting to access User A's project.
  - Auth tests pass with 100% success.

---

### Phase 3: Certificate Template Upload & Visual Designer
- **Objective:** Enable certificate background upload and interactive drag-and-drop canvas designer with typography controls.
- **Key Tasks:**
  - Backend: Template upload endpoint (`POST /api/v1/templates`) with MIME type validation, file size limit (10MB), and image dimension extraction.
  - Backend: Template field schema endpoints (`GET/PUT /api/v1/templates/{id}/fields`).
  - Frontend: File dropzone for template backgrounds with instant preview and dimension inspection.
  - Frontend: Interactive Fabric.js canvas editor allowing users to add, drag, resize, rotate, and align dynamic text variables (`{{name}}`, `{{course}}`, etc.) and QR code placeholder.
  - Frontend: Properties panel for font family, font size, weight, text color, alignment, and coordinates.
- **Verification & Definition of Done:**
  - User can upload a certificate image, place multiple dynamic text fields, style them, and click "Save".
  - Refreshing the page reloads the canvas state identically from the database.

---

### Phase 4: Excel/CSV Ingestion & Validation Engine
- **Objective:** Ingest recipient spreadsheets, parse dynamic columns, and provide an interactive validation report with error recovery.
- **Key Tasks:**
  - Backend: Recipient import and validation endpoints (`POST /api/v1/recipients/import`, `POST /api/v1/recipients/validate`).
  - Backend: Validation engine checking RFC 5322 emails, missing mandatory values (`name`), and batch duplicates.
  - Frontend: File dropzone supporting `.xlsx`, `.xls`, `.csv` with SheetJS parser.
  - Frontend: Column mapping interface (Map spreadsheet columns -> template variable keys).
  - Frontend: Interactive Validation Report table highlighting invalid rows in red with options to skip invalid rows or fix inline.
- **Verification & Definition of Done:**
  - Uploading a 10-row spreadsheet with 1 invalid email and 1 missing name correctly detects the 2 errors.
  - User can toggle "Skip invalid rows" and proceed with the remaining 8 valid recipients.

---

### Phase 5: High-Resolution Certificate Generation Engine
- **Objective:** Render personalized PNG and PDF certificates with unique certificate numbers and embedded verification QR codes.
- **Key Tasks:**
  - Backend: Certificate rendering pipeline using Pillow and ReportLab.
  - Backend: Verification code generator (unique alphanumeric format) and QR code generation using `qrcode` library.
  - Backend: Variable substitution replacing `{{name}}`, `{{course}}`, etc., with recipient row data.
  - Backend: Batch generation endpoint producing files stored in `/storage/certificates/` with ZIP bundle export.
  - Frontend: Real-time single-recipient preview modal with carousel flipping through real records.
- **Verification & Definition of Done:**
  - A test batch of 10 recipients renders 10 high-resolution PNGs and 10 PDFs with crisp typography and distinct QR codes.
  - Generated files can be downloaded individually or as a single ZIP archive.

---

### Phase 6: Email Workflow, Queue & Retries
- **Objective:** Configure SMTP credentials, compose templated emails, send single test emails, and dispatch bulk campaigns via background workers with retries.
- **Key Tasks:**
  - Backend: SMTP account setup with encrypted password storage (`email_accounts` table).
  - Backend: Send single test email endpoint (`POST /api/v1/email/test`).
  - Backend: Redis-backed queue worker (RQ) executing bulk email jobs with bounded retries and exponential backoff.
  - Backend: Campaign dispatch endpoint (`POST /api/v1/campaigns/{id}/start`) with idempotency lock.
  - Frontend: Email template editor supporting subject/body variables and attachment selectors (PDF/PNG).
  - Frontend: Live progress tracker displaying real-time sent/failed counters and streaming logs.
- **Verification & Definition of Done:**
  - User sends a test email to their own address and receives the certificate attachment.
  - Bulk send dispatches to 3 recipients successfully; simulated transient network error is retried and logged safely without blocking the web API.

---

### Phase 7: Public QR Verification & Campaign History
- **Objective:** Implement the public certificate verification page and campaign history audit logs.
- **Key Tasks:**
  - Backend: Public verification API (`GET /api/v1/verify/{code}`) returning authenticity status, recipient name, issue date, and issuing organization.
  - Frontend: Public verification view (`/verify/:code`) with verified badge, certificate metadata, and PDF download button.
  - Frontend: Campaign History dashboard showing previous campaigns, delivery stats, failed recipient logs, and a "Retry Failed Only" button.
- **Verification & Definition of Done:**
  - Scanning the QR code from a generated certificate opens the public verification page and displays "VERIFIED AUTHENTIC".
  - Campaign history accurately shows sent vs. failed records and allows isolated retry.

---

### Phase 8: Production Hardening, Testing & Documentation
- **Objective:** Perform security audits, comprehensive automated testing, rate limiting, and write complete deployment documentation.
- **Key Tasks:**
  - Security audit: Verify Argon2id password hashing, credential encryption at rest, path traversal prevention, and rate limits on auth and verify endpoints.
  - Automated tests: End-to-end integration test suite covering the full user flow (Upload -> Map -> Design -> Render -> Verify).
  - Documentation: Update README with step-by-step local setup instructions, Docker setup, and troubleshooting guide.
- **Verification & Definition of Done:**
  - All automated test suites pass cleanly.
  - Complete demo test flow can be executed from a fresh environment in under 5 minutes without developer assistance.

---

### Phase 9: Optional AI Assistance (Non-Blocking Helpers)
- **Objective:** Add optional AI helpers for email drafting and automatic column mapping, ensuring the core app remains 100% functional without AI.
- **Key Tasks:**
  - Backend: Optional LLM API integration with strict timeout and fallback handlers.
  - Frontend: "Draft with AI" button in email editor (e.g., prompt: *"Friendly workshop completion certificate email"*).
  - Frontend: "Auto-Map Columns with AI" button in spreadsheet mapping screen.
- **Verification & Definition of Done:**
  - If AI key is present, suggestions populate with 1 click for user review/approval.
  - If AI key is missing or invalid, a friendly notice is displayed and the manual workflow operates uninterrupted.
