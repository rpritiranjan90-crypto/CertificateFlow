# Technical Requirements Document (TRD)

**Project Name:** CertificateFlow  
**Version:** 1.0.0  
**Date:** September 4, 2026  
**Architecture:** Decoupled Single-Page App (SPA) + Async REST API + Background Worker  

---

## 1. System Architecture Overview

CertificateFlow follows a clean, modular, and decoupled architecture designed for local reliability, high performance, and clear separation of concerns.

```
+-------------------------------------------------------------------+
|                        CLIENT BROWSER                             |
|  React 18 + TypeScript + Vite + Tailwind CSS + MUI + Fabric.js    |
+-------------------------------------------------------------------+
                                  |
                                  | HTTPS / JSON (REST API)
                                  v
+-------------------------------------------------------------------+
|                       FASTAPI BACKEND                             |
|  - API Gateway / Router (/api/v1)                                 |
|  - Auth & Session Security (Argon2id + JWT / Secure Cookies)      |
|  - Project & Template Service                                     |
|  - Spreadsheet Ingestion & Data Validation Engine                 |
|  - Campaign Coordinator                                           |
|  - Verification Service                                           |
+-------------------------------------------------------------------+
         |                        |                         |
         v                        v                         v
+-----------------+      +-----------------+      +-----------------+
|  PostgreSQL DB  |      |   Redis Queue   |      |  Local Storage  |
| (SQLAlchemy ORM)|      | (RQ / Celery)   |      | (Uploads/PDFs)  |
+-----------------+      +-----------------+      +-----------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                    PYTHON BACKGROUND WORKER                       |
|  - Certificate Generator Engine (Pillow / ReportLab)              |
|  - Dynamic QR Code Generator (qrcode library)                     |
|  - Bulk SMTP Email Dispatcher with Bounded Retries & Backoff      |
+-------------------------------------------------------------------+
                                  |
                                  v
                         +-----------------+
                         |   SMTP Server   |
                         | (Mailpit/Gmail) |
                         +-----------------+
```

---

## 2. Technology Stack & Component Justifications

### 2.1 Frontend Layer
| Technology | Role & Purpose |
| :--- | :--- |
| **React 18 + TypeScript + Vite** | High-performance SPA with strict compile-time type safety and lightning-fast developer experience. |
| **Tailwind CSS + MUI** | Modern, professional, responsive UI system. Tailwind provides layout utility agility; MUI provides rich accessible components (modals, steppers, select dropdowns, tables). |
| **TanStack Query (React Query)** | Robust server-state caching, optimistic updates, request deduplication, and automatic polling for campaign progress. |
| **React Hook Form + Zod** | Controlled, performant, schema-validated forms for project setup, field mapping, and email configuration. |
| **Fabric.js** | Interactive 2D HTML5 canvas library for drag-and-drop dynamic certificate field placement, resizing, font styling, and coordinate tracking. |
| **SheetJS (xlsx)** | Fast client-side spreadsheet parsing and structure validation for `.xlsx`, `.xls`, and `.csv`. |

### 2.2 Backend Layer
| Technology | Role & Purpose |
| :--- | :--- |
| **FastAPI + Pydantic v2** | High-throughput asynchronous Python web framework with automated OpenAPI documentation and rigorous input/output validation. |
| **SQLAlchemy 2.0 (Async)** | Modern Python ORM providing type-safe database queries, transactional integrity, and parameterized execution against SQL injection. |
| **Alembic** | Database schema migrations management with repeatable version control. |
| **PostgreSQL 16** | Robust ACID-compliant relational database for structured user, project, campaign, certificate, and audit data. |
| **Redis 7** | In-memory message broker and caching layer managing asynchronous generation and email queues. |
| **Python Background Worker (RQ)** | Lightweight, reliable task runner isolating heavy CPU (image/PDF rendering) and I/O (SMTP email dispatch) tasks from the web API. |

### 2.3 Image, PDF & Verification Libraries
| Library | Purpose |
| :--- | :--- |
| **Pillow (PIL Fork)** | High-resolution image manipulation, text rendering with TrueType fonts, and template compositing. |
| **ReportLab** | Print-quality vector PDF generation and embedding high-res certificate imagery. |
| **qrcode[pil]** | Generates verifiable QR codes embedded directly onto certificates, linking to the public verification endpoint. |
| **Cryptography (Fernet / AES-GCM)** | Encrypts user-provided SMTP credentials at rest in the database. |
| **Passlib (Argon2id)** | State-of-the-art password hashing. |

---

## 3. Service Boundaries & Responsibilities

1. **Authentication Service:**
   - User registration with unique email validation.
   - Password hashing via Argon2id (work factor tuned for security and latency).
   - JWT creation (short-lived access tokens, secure HTTP-only refresh mechanism).
   - Resource access authorization (Strict tenant isolation: queries enforce `user_id == current_user.id`).

2. **Template & Designer Service:**
   - Validates template uploads (allowed MIME types: `image/png`, `image/jpeg`, `image/webp`; max size: 10MB).
   - Manages template metadata (width, height, orientation).
   - Saves and retrieves field coordinate layouts (`x`, `y`, `width`, `height`, `font_family`, `font_size`, `font_weight`, `color`, `alignment`, `rotation`).

3. **Data Ingestion & Validation Service:**
   - Ingests tabular recipient data and stores row payloads in JSONB columns (`data_json`).
   - Executes validation rules:
     - Detects empty required fields (`name`, `email`).
     - Validates RFC 5322 email formatting.
     - Flags duplicate email addresses within a single batch.
   - Generates summary reports: `{ total: 100, valid: 98, invalid: 2, errors: [...] }`.

4. **Rendering & Generation Engine:**
   - Runs inside the background worker.
   - Substitutes dynamic variables (`{{name}}`, `{{course}}`, `{{date}}`) for each recipient row.
   - Generates a unique, non-guessable verification code (e.g., `CERT-2026-X8F9A2`).
   - Generates and pastes the verification QR code onto the canvas at user-specified coordinates.
   - Exports high-res PNG (300 DPI equivalent) and PDF formats to configured local storage.

5. **Email Dispatcher & Queue Worker:**
   - Reads decrypted SMTP settings for the user's configured account.
   - Renders personalized email subject and body using template variables.
   - Attaches generated certificates (PDF and/or PNG).
   - Handles network timeouts and rate limits with exponential backoff (e.g., 3 retries: 2s, 8s, 30s).
   - Records discrete status logs per recipient (`SENT`, `FAILED`, `RETRYING`) with safe error messages.

6. **Public Verification Service:**
   - Lightweight public endpoint: `/api/v1/verify/{verification_code}`.
   - Returns certificate authenticity status, recipient name, project/event title, issue date, and issuing organization.
   - Rate-limited to prevent brute-force enumeration of verification codes.

---

## 4. API Conventions & Standards

1. **URL Prefix:** All REST API endpoints are prefixed with `/api/v1`.
2. **Response Structure:** Predictable JSON envelopes:
   ```json
   {
     "success": true,
     "data": { ... },
     "message": "Operation completed successfully"
   }
   ```
3. **Error Handling Standard:** Standard HTTP status codes with structured error payloads:
   ```json
   {
     "success": false,
     "error": {
       "code": "VALIDATION_FAILED",
       "message": "The recipient data contains 2 malformed email addresses.",
       "details": [
         { "row": 4, "field": "email", "value": "invalid-email@", "issue": "Malformed email" }
       ]
     }
   }
   ```
4. **Idempotency:** Campaign dispatch triggers (`POST /api/v1/campaigns/{id}/start`) use state locks and unique campaign IDs to prevent duplicate batch dispatch.

---

## 5. Non-Negotiable Technical Constraints

- **Zero Plaintext Secrets:** Passwords, JWT secrets, and SMTP passwords must never appear in logs, client responses, or version control.
- **TLS Verification Enforced:** Outbound SMTP connections must enforce TLS/STARTTLS verification without insecure bypass options.
- **Resource Ownership Verification:** Every single database query accessing projects, templates, recipients, campaigns, or credentials must explicitly filter by authenticated `user_id`.
- **Safe File Paths:** Uploaded and generated files are named using randomized UUIDs stored in managed directories (`/uploads/templates/`, `/storage/certificates/`), strictly preventing directory traversal.
