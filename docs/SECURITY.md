# Security Policy & Safe Development Standards (`SECURITY.md`)

**Project Name:** CertificateFlow
**Version:** 1.0.0 (Phase 10 Release)
**Date:** September 2026
**Core Principle:** Security is an integrated architecture requirement, not a post-launch checklist.

---

## 1. Threat Model & Implemented Security Controls

| Threat Category | Primary Risk | Implemented Technical Mitigation |
| :--- | :--- | :--- |
| **Credential Theft** | Database compromise exposing passwords or SMTP secrets. | Passwords hashed using **Argon2id** (`passlib[argon2]`); SMTP secrets encrypted at rest using **AES-256-GCM / Fernet**; plaintext secrets are never returned in API responses or logs. |
| **Cross-Tenant Access (IDOR/BOLA)** | User A inspecting or modifying User B's templates, datasets, certificates, or reports. | **Strict Ownership Enforcement**: Every database query and endpoint explicitly filters by authenticated `user_id == current_user.id`. |
| **Malicious Uploads & RCE** | Uploading PHP/executable files or oversized images to cause RCE or DoS. | Multi-tier validation: file extension whitelist, MIME header validation, PIL magic byte binary parsing, and a 10MB size ceiling. |
| **Path Traversal Attacks** | Manipulating filename headers (`../../etc/passwd`) to read/write arbitrary system files. | Uploaded and rendered files are stored exclusively using generated **UUID4** filenames; raw user filenames are never used in filesystem paths. Containment validated with `Path.resolve()`. |
| **SQL Injection** | Attacker crafting malicious SQL queries through search or spreadsheet inputs. | Exclusively use **SQLAlchemy 2.0 Async ORM with parameterized queries**. Zero string-concatenated SQL queries across the entire codebase. |
| **CSV Formula Injection** | Excel/Calc executing malicious DDE commands (`=CMD()`, `@SUM()`) from exported spreadsheets. | **Cell Sanitization**: All user-supplied string cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` are automatically prefixed with `'` in all CSV report exports. |
| **Email Header Injection** | Malicious subject lines or recipient headers injecting CRLF (`\r\n`) to send spam. | Strict validation rejecting CRLF characters in email subjects, recipient names, and sender headers. |
| **Brute-Force Enumeration** | Attackers guessing verification codes or user passwords. | Sliding-window rate limiting on `/api/v1/auth/login`, `/api/v1/auth/register`, and `/api/v1/verify/{code}`; high-entropy verification codes (`CF-XXXXXXXXXXXXXXXX`). |
| **Timing Attacks on Verification** | Attackers measuring response times to brute-force verification tokens. | Cryptographic constant-time comparison via `hmac.compare_digest()` on SHA-256 token hashes. |
| **Information & Stack Leakage** | Database errors or unhandled exceptions leaking table structures or disk paths. | **Centralized Exception Handlers**: Map all unhandled and database errors to clean generic JSON errors with a correlation `X-Request-ID`; zero internal traces or credentials exposed. |
| **CORS & Clickjacking** | Malicious origins querying authenticated endpoints or embedding the app in an iframe. | Explicit origin whitelist in CORS middleware (disallowing `*` with credentials); `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and restrictive `Content-Security-Policy`. |
| **Container & Supply Chain** | Root container breakout or untracked development secrets in production images. | Non-root container execution (`appuser` UID 10001); multi-stage builds; strict `.dockerignore`; automated GitHub Actions CI testing and secret auditing. |

---

## 2. Cryptography & Authentication Standards

### 2.1 Password Hashing (Argon2id)
- Hasher: **Argon2id** (OWASP recommended parameters: memory_cost=64MB, time_cost=2, parallelism=2).
- Minimum password length: 8 characters.
- Plaintext passwords are never logged, persisted, or returned in responses.

### 2.2 Token & Session Lifecycle
- Short-lived signed JWT access tokens (15–30 minutes) passed in the `Authorization: Bearer <token>` header.
- Long-lived signed JWT refresh tokens (7 days) stored exclusively in `HttpOnly`, `SameSite=lax`, and `Secure` (in production) cookies.
- Server-side active session tracking in `refresh_sessions` with instant revocation on logout.

### 2.3 Secret Encryption at Rest
- User-provided SMTP credentials stored in `email_provider_configs.encrypted_secret` are encrypted using symmetric Fernet/AES-GCM encryption.
- Encryption key is derived from the environment variable `ENCRYPTION_KEY` and never committed to source control.
- In-memory decryption occurs only at the exact moment of SMTP socket dispatch.

---

## 3. Request Correlation & Security Headers

### 3.1 Request Correlation (`X-Request-ID`)
Every incoming HTTP request receives or preserves a validated `X-Request-ID` header (formatted as `cf_<hex>`):
- Attached to `request.state.request_id` and included in response headers.
- Included in all error responses (`error.request_id`) and structured logging records.

### 3.2 Security Response Headers
The following headers are automatically injected into all HTTP responses via [`backend/app/core/middleware.py`](file:///c:/Users/rprit/Documents/MINOR%20PROJECT%202/backend/app/core/middleware.py):
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: geolocation=(), camera=(), microphone=()`
- `Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' ws: wss:;`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` (enabled in production HTTPS)

---

## 4. Startup & Environment Fail-Fast Guardrails

During startup in [`backend/app/core/startup.py`](file:///c:/Users/rprit/Documents/MINOR%20PROJECT%202/backend/app/core/startup.py), the application enforces strict production constraints:
1. Rejects default or empty `SECRET_KEY`.
2. Rejects default or empty `ENCRYPTION_KEY`.
3. Rejects `DEBUG=True` when `ENVIRONMENT=production`.
4. Rejects CORS wildcard `*` when credentials are enabled.
5. Verifies storage directory existence and writeability before accepting traffic.
6. Startup error messages strictly omit all secret values.

---

## 5. Security Audit Scope & Status

This application has undergone an **Application-Level Security Hardening Review** covering all API endpoints, auth lifecycle, data pipelines, file handling, cryptographic verification, logging, containerization, and error masking.

Automated security and IDOR test suites are continuously executed in `backend/tests/test_*_security.py` with 100% pass rates.
