# CertificateFlow — Operations, Backup & Runbook Guide (`OPERATIONS.md`)

**System:** CertificateFlow (Certificate Generator & Bulk Mailer)  
**Architecture:** Decoupled FastAPI Backend + React/Vite SPA + PostgreSQL 16 + Redis Task Engine  
**Version:** 1.0.0 (Phase 9 Hardened)

---

## 1. Environment Setup & Configuration

### 1.1 Configuration Files
- Configuration is loaded via `.env` files using Pydantic Settings in [`backend/app/core/config.py`](file:///c:/Users/rprit/Documents/MINOR%20PROJECT%202/backend/app/core/config.py).
- For local development, copy `.env.example` to `.env`.
- For production environments, environment variables must be securely injected by your deployment orchestrator or secrets manager (e.g. AWS Secrets Manager, HashiCorp Vault, Doppler).

### 1.2 Required Production Variables
```bash
# Core Environment
ENVIRONMENT=production
DEBUG=false
APP_NAME=CertificateFlow
API_V1_STR=/api/v1
PUBLIC_APP_URL=https://certificates.example.com

# Critical Cryptographic Secrets (Minimum 32 random characters)
SECRET_KEY=CHANGE_THIS_TO_A_HIGH_ENTROPY_64_CHAR_HEX_SECRET
ENCRYPTION_KEY=CHANGE_THIS_TO_A_VALID_FERNET_32_BYTE_KEY=

# Database Connection (PostgreSQL 16)
DATABASE_URL=postgresql+asyncpg://prod_user:prod_secure_password@postgres-db:5432/certificateflow

# Redis Broker (Queue & Sliding-Window Rate Limiting)
REDIS_URL=redis://redis-server:6379/0

# Storage Paths (Must be persistent mounts outside web root)
STORAGE_ROOT=/var/lib/certificateflow/storage
UPLOAD_DIR=/var/lib/certificateflow/storage/uploads
CERTIFICATE_STORAGE_DIR=/var/lib/certificateflow/storage/certificates

# CORS Allowed Origins (Explicit domains only; never '*' with credentials)
CORS_ORIGINS=https://certificates.example.com,https://admin.example.com

# Cookie Security
COOKIE_SECURE=true
COOKIE_SAMESITE=lax
COOKIE_DOMAIN=.example.com
```

---

## 2. Database Operations (PostgreSQL 16)

### 2.1 Applying Schema Migrations
```bash
# Apply all pending Alembic migrations
cd backend
alembic upgrade head
```

### 2.2 Migration Rollback
```bash
# Roll back the most recent single migration
cd backend
alembic downgrade -1
```

### 2.3 Manual Database Backup Procedure
> [!NOTE]
> Run manual database dumps prior to performing schema migrations or major production deployments.

```bash
# 1. Export standard custom-format compressed backup (.dump)
pg_dump -h localhost -p 5432 -U postgres -d certificateflow -Fc -f "/var/backups/certificateflow_$(date +%Y%m%d_%H%M%S).dump"

# 2. Export plain-text SQL schema and data dump
pg_dump -h localhost -p 5432 -U postgres -d certificateflow -f "/var/backups/certificateflow_$(date +%Y%m%d_%H%M%S).sql"
```

### 2.4 Manual Database Restore Procedure
```bash
# 1. Terminate existing connections and recreate empty database
psql -h localhost -U postgres -c "DROP DATABASE IF EXISTS certificateflow;"
psql -h localhost -U postgres -c "CREATE DATABASE certificateflow;"

# 2. Restore from custom-format backup (.dump)
pg_restore -h localhost -p 5432 -U postgres -d certificateflow -v "/var/backups/certificateflow_YYYYMMDD_HHMMSS.dump"

# Alternatively restore from SQL script:
psql -h localhost -p 5432 -U postgres -d certificateflow -f "/var/backups/certificateflow_YYYYMMDD_HHMMSS.sql"

# 3. Verify schema state
cd backend
alembic current
```

---

## 3. Storage Subsystem & Artifact Backups

### 3.1 Storage Layout
- User Template Backgrounds: `$STORAGE_ROOT/uploads/templates/{uuid4}.png`
- Ingested CSV/Excel Datasets: `$STORAGE_ROOT/uploads/datasets/{uuid4}.csv`
- Rendered Certificates (PNG/PDF): `$STORAGE_ROOT/certificates/{uuid4}.pdf`

### 3.2 Manual Storage Backup
```bash
# Tar and compress active storage directory
tar -czvf "/var/backups/certificateflow_storage_$(date +%Y%m%d_%H%M%S).tar.gz" -C /var/lib/certificateflow storage
```

### 3.3 Storage Restore
```bash
# Extract storage archive into designated storage root
tar -xzvf "/var/backups/certificateflow_storage_YYYYMMDD_HHMMSS.tar.gz" -C /var/lib/certificateflow/
```

---

## 4. Health Checks & Observability

### 4.1 Liveness Probe (`GET /api/v1/health/live`)
- Used by load balancers and Kubernetes/Docker daemon to verify the Python web server is alive and accepting TCP/HTTP connections.
- Expected HTTP status: `200 OK`.
- Response: `{"status": "alive", "timestamp": "2026-09-07T..."}`.

### 4.2 Readiness Probe (`GET /api/v1/health/ready`)
- Checks live PostgreSQL connectivity and verifies that the storage directories are writable.
- Returns `200 OK` when ready to serve traffic.
- Returns `503 Service Unavailable` if database connectivity is lost or disk is unwritable.
- Response payload strictly omits database passwords, usernames, and server paths:
  ```json
  {
    "status": "ready",
    "database": { "status": "connected", "latency_ms": 1.25 },
    "storage": { "status": "ready", "latency_ms": 0.45 },
    "timestamp": "2026-09-07T..."
  }
  ```

### 4.3 Request Tracing & Correlation (`X-Request-ID`)
- Every HTTP request receives a unique `X-Request-ID` header (e.g. `cf_9a8b7c6d5e4f`).
- When troubleshooting client issues, locate corresponding logs by grepping the Request ID:
  ```bash
  grep "cf_9a8b7c6d5e4f" /var/log/certificateflow/backend.log
  ```

---

## 5. Security Incident Response Basics

1. **Compromised User Password:**
   - Invalidate all active user sessions: `UPDATE refresh_sessions SET is_revoked = true WHERE user_id = '<user_uuid>';`
   - Trigger password reset.

2. **Compromised SMTP Credentials:**
   - Immediately update or remove the `email_provider_configs` record for the affected project.
   - Rotate the external SMTP password with the mail provider.

3. **Revoking Fraudulent / Compromised Certificates:**
   - Issue immediate revocation via the Certificate Dashboard or API:
     `POST /api/v1/projects/{projectId}/certificates/{certId}/revoke` with `revocation_reason`.
   - The public verification page (`/verify/:code`) will instantly reflect the "REVOKED" status with timestamp and reason.
