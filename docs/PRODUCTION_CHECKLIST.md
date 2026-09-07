# Production Deployment Checklist (`PRODUCTION_CHECKLIST.md`)

Use this checklist before promoting any deployment of CertificateFlow to staging or production.

---

### 🔒 Security Configuration
- [ ] **`SECRET_KEY`**: Configured with a cryptographically secure, high-entropy string (>= 32 characters). Not using the default development key.
- [ ] **`ENCRYPTION_KEY`**: Configured with a valid Fernet/AES-GCM key (32 url-safe base64-encoded bytes). Not using the default dev key.
- [ ] **`ENVIRONMENT`**: Explicitly set to `production`.
- [ ] **`DEBUG`**: Explicitly set to `false`. (`/docs` and `/redoc` swagger UIs are disabled in production).
- [ ] **CORS**: `CORS_ORIGINS` specifies explicit trusted domain URLs (e.g. `https://certificates.example.com`). Wildcard `*` with credentials is strictly prohibited.
- [ ] **HTTPS / TLS**: Reverse proxy (Nginx, Caddy, Cloudflare, AWS ALB) terminates TLS with valid certificates.
- [ ] **Cookie Flags**: `COOKIE_SECURE=true` and `COOKIE_SAMESITE=lax` enabled for all refresh session cookies.
- [ ] **Security Headers**: Verified that `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` headers are active.
- [ ] **Repository Hygiene**: Confirmed that `.env`, logs, and temporary storage files are ignored by git.

---

### 🗄️ Database & Schema
- [ ] **PostgreSQL 16**: Verified running and accessible with dedicated non-superuser credentials.
- [ ] **Migrations**: Executed `alembic upgrade head` to verify all schema tables, indexes, and foreign keys are applied.
- [ ] **Backup Schedule**: Established automated daily `pg_dump` snapshots with off-site retention.
- [ ] **Connection Pool**: `DB_POOL_SIZE` (default 20) and `DB_MAX_OVERFLOW` (default 10) tuned for host capacity.

---

### 💾 Storage & Filesystem
- [ ] **Persistent Volume**: Storage mount (`STORAGE_ROOT`) points to persistent, backed-up storage outside the web server directory.
- [ ] **Write Permissions**: Process user (`appuser` / daemon) has read/write permissions to `$STORAGE_ROOT/uploads` and `$STORAGE_ROOT/certificates`.
- [ ] **File Cleanup**: Storage retention or archiving policy established for temporary zip archives and orphaned uploads.

---

### 📧 SMTP & Email Workflow
- [ ] **SMTP Provider**: Configured valid production SMTP server (Amazon SES, SendGrid, Mailgun, Postmark, Google Workspace).
- [ ] **Test Email**: Sent a successful test email to an internal inbox with certificate PDF attachment.
- [ ] **Retry Bounds**: Confirmed `SMTP_MAX_RETRIES` (3) and `SMTP_TIMEOUT_SECONDS` (30.0) are active to protect workers.

---

### 📊 Observability & Diagnostics
- [ ] **Liveness Probe**: Integrated `GET /api/v1/health/live` into orchestrator / container healthcheck.
- [ ] **Readiness Probe**: Integrated `GET /api/v1/health/ready` into ingress / load balancer routing.
- [ ] **Logging Destination**: Centralized log shipping configured (Datadog, CloudWatch, Loki, ELK) to capture structured logs with `X-Request-ID`.
- [ ] **Log Redaction**: Verified that passwords, JWT tokens, and SMTP credentials never appear in server output logs.

---

### 🚀 Application Build & Smoke Test
- [ ] **Backend Tests**: Executed `pytest backend/tests` — all 71 tests passing cleanly (100%).
- [ ] **Frontend Build**: Executed `npm run build` in `frontend/` with 0 TypeScript compilation errors.
- [ ] **Manual Smoke Flow**:
  1. Register / Login with Argon2id credentials.
  2. Create a Project and upload a background Template.
  3. Place fields dynamically in the Visual Canvas Designer.
  4. Upload and validate a recipient dataset spreadsheet.
  5. Generate high-resolution certificates with QR codes.
  6. Verify certificate authenticity on public verification portal (`/verify/:code`).
  7. Export sanitized CSV audit report.
