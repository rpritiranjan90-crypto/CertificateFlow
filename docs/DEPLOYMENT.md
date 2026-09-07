# CertificateFlow — Production Deployment Guide (`DEPLOYMENT.md`)

**System:** CertificateFlow (Certificate Generator & Bulk Mailer)  
**Version:** 1.0.0 (Phase 10 Release)  
**Target Environments:** Self-Hosted Docker Compose, Cloud Virtual Machines (AWS EC2, DigitalOcean, Hetzner), and Managed Container Platforms (Render, Railway, Fly.io).

---

## 1. Production Architecture Overview

```
                          Internet Traffic (HTTPS)
                                     │
                                     ▼
                      +─────────────────────────────+
                      |   TLS Termination / Nginx   |
                      |   (Port 80 / Port 443)      |
                      +─────────────────────────────+
                                     │
                    ┌────────────────┴────────────────┐
                    │ /api/*, /health                 │ /* (Static SPA)
                    ▼                                 ▼
      +───────────────────────────+     +───────────────────────────+
      |  FastAPI Backend (Port    |     |  React 18 SPA (Compiled   |
      |  8000, Python 3.13)       |     |  Nginx Static Files)      |
      +───────────────────────────+     +───────────────────────────+
              │             │
              ▼             ▼
      +──────────────+ +───────────────────────────────+
      |  PostgreSQL  | | Persistent Storage Mount      |
      |  16 (DB)     | | (/app/storage/uploads & certs)|
      +──────────────+ +───────────────────────────────+
```

---

## 2. Docker Compose Production Deployment

### 2.1 Prerequisites
- Docker Engine 24.0+
- Docker Compose v2.20+
- Linux VM with at least 1 GB RAM (2 GB recommended for high-volume PDF rendering)

### 2.2 Step 1: Clone Repository
```bash
git clone https://github.com/rpritiranjan90-crypto/CertificateFlow.git
cd CertificateFlow
```

### 2.3 Step 2: Generate Production Secrets
```bash
# 1. Generate high-entropy SECRET_KEY (64-char hex)
python3 -c "import secrets; print(secrets.token_hex(32))"

# 2. Generate ENCRYPTION_KEY for SMTP password database encryption (Fernet)
python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

### 2.4 Step 3: Configure `.env`
Create a `.env` file in the root directory:
```bash
ENVIRONMENT=production
DEBUG=false
APP_NAME=CertificateFlow
API_V1_STR=/api/v1
PUBLIC_APP_URL=https://certificates.example.com

SECRET_KEY=<PASTE_GENERATED_SECRET_KEY_HERE>
ENCRYPTION_KEY=<PASTE_GENERATED_FERNET_KEY_HERE>

POSTGRES_USER=postgres
POSTGRES_PASSWORD=<STRONG_DATABASE_PASSWORD>
POSTGRES_DB=certificateflow

CORS_ORIGINS=https://certificates.example.com
COOKIE_SECURE=true
COOKIE_SAMESITE=lax
```

### 2.5 Step 4: Execute Database Migrations
Run Alembic migrations inside a temporary backend container:
```bash
docker compose -f docker-compose.prod.yml run --rm backend alembic upgrade head
```

### 2.6 Step 5: Start the Stack
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### 2.7 Step 6: Verify Deployment Health
```bash
# Check container status
docker compose -f docker-compose.prod.yml ps

# Check readiness probe
curl -f http://localhost/api/v1/health/ready
```

---

## 3. HTTPS & TLS Termination

### 3.1 Using Caddy (Recommended Automatic TLS)
Install Caddy on the host system to automatically obtain and renew Let's Encrypt SSL certificates:
```caddy
# /etc/caddy/Caddyfile
certificates.example.com {
    reverse_proxy localhost:80
}
```
Reload Caddy:
```bash
sudo systemctl reload caddy
```

### 3.2 Using Nginx + Certbot
```nginx
# /etc/nginx/sites-available/certificateflow
server {
    server_name certificates.example.com;

    location / {
        proxy_pass http://127.0.0.1:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
Obtain certificate:
```bash
sudo certbot --nginx -d certificates.example.com
```

---

## 4. Free & Low-Cost Deployment Blueprint

For project presentations, demos, or zero-cost hosting:

| Component | Free/Low-Cost Provider | Setup Notes |
| :--- | :--- | :--- |
| **Frontend SPA** | Cloudflare Pages / Vercel / Netlify | Free unlimited bandwidth, automatic global CDN. Set build command: `npm run build`, output dir: `dist`. |
| **Backend API** | Render / Railway / Fly.io | Deploy `backend/Dockerfile`. Attach persistent disk for `/app/storage`. |
| **Database** | Supabase / Neon / Render PostgreSQL | Free managed PostgreSQL 16 tier. Set `DATABASE_URL` in environment variables. |
| **SMTP Delivery** | Brevo / SendGrid / Amazon SES | Free tier provides 100–300 free emails per day for recipient testing. |

---

## 5. Rollback Runbook

If a deployment fails validation or causes an outage:

1. **Revert Containers:**
   ```bash
   git checkout <PREVIOUS_STABLE_COMMIT_OR_TAG>
   docker compose -f docker-compose.prod.yml up -d --build
   ```

2. **Roll Back Database Schema (if migration was applied):**
   ```bash
   docker compose -f docker-compose.prod.yml run --rm backend alembic downgrade -1
   ```

3. **Verify Restored Health:**
   ```bash
   curl -f http://localhost/api/v1/health/ready
   ```
