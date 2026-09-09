# PROJECT SYNOPSIS
## CertificateFlow: Enterprise Automated Certificate Generator, Bulk Mailer & Cryptographic Verification Platform

---

### 📌 Project Metadata
- **Project Title:** CertificateFlow — Automated Certificate Generator, Bulk Mailer & Cryptographic Verification Platform
- **Project Type:** Minor Project II (B.Tech Computer Science & Engineering)
- **Author / Developer:** Pritiranjan Rout
- **Repository:** https://github.com/rpritiranjan90-crypto/CertificateFlow
- **Live Production URL:** https://certificateflow.pages.dev
- **Production API Base:** https://certificateflow-api.onrender.com
- **Domain:** Full-Stack Web Development, Cloud Computing, Cryptography, Automated Workflow & Document Processing

---

### 1. Introduction & Background
In educational institutions, universities, corporate enterprises, hackathons, and professional training organizations, issuing verifiable certificates of participation and achievement to thousands of attendees is a crucial administrative task. Traditional methods involve manually editing design templates in graphic software, populating recipient names row-by-row, exporting individual PDF files, and sending personalized emails one by one. This manual approach is highly labor-intensive, error-prone, vulnerable to credential forgery, and impossible to scale for large cohorts.

**CertificateFlow** is a modern, end-to-end cloud platform designed to completely automate and secure the certificate lifecycle. It provides an interactive visual template designer, streaming ingestion for CSV/Excel datasets, high-speed batch rendering of high-resolution PDF/PNG certificates, automated bulk email dispatch with delivery tracking, and tamper-proof public cryptographic QR code verification.

---

### 2. Problem Statement & Motivation
Existing solutions suffer from several critical shortcomings:
1. **Inefficient Manual Workflows:** Generating hundreds or thousands of personalized certificates takes hours or days when done manually.
2. **High Forgery & Fraud Risks:** Standard PDF certificates lack cryptographic proof of authenticity and can be easily edited or falsified using standard image editing tools.
3. **Complex Delivery Pipelines:** Organizations struggle with sending personalized bulk emails with attachments without hitting rate limits or triggering spam filters.
4. **Poor Verification Mechanisms:** Employers and third parties have no automated, instant way to verify whether a presented certificate was authentically issued by the claiming institution.

CertificateFlow addresses these problems by combining a high-performance visual design studio, asynchronous batch document rendering engines, cryptographic token hashing, and an instant public verification portal.

---

### 3. Objectives of the Project
- **Interactive Visual Canvas Studio:** Develop an intuitive drag-and-drop template designer with dynamic text field placeholders, customizable typography, and positioning coordinates.
- **Automated Dataset Parsing & Mapping:** Provide seamless ingestion of large CSV and Excel spreadsheets with automatic header detection and data validation.
- **High-Throughput Batch Generation:** Implement an asynchronous rendering engine capable of generating thousands of high-resolution vector PDF and raster PNG certificates within seconds.
- **Secure Bulk Email Dispatch:** Build a resilient bulk mailing subsystem with Fernet-encrypted SMTP credentials, dynamic email templating, and real-time delivery state tracking.
- **Cryptographic Tamper-Proof Verification:** Implement SHA-256 token hashing and instant QR code verification allowing third parties to validate credentials without revealing sensitive internal student records.
- **Enterprise Security & Reliability:** Enforce OWASP security standards, Argon2id password hashing, HttpOnly session handling, and cloud-native multi-tier edge deployment.

---

### 4. System Architecture & Workflow

CertificateFlow utilizes a decoupled, modern three-tier cloud architecture:
1. **Frontend Presentation Layer:** React 18 + TypeScript + Vite + Tailwind CSS + Fabric.js, deployed on Cloudflare Pages global Edge CDN.
2. **Micro-Proxy Routing Layer:** Cloudflare Pages Functions (`frontend/functions/api/[[catchall]].ts`) acting as an edge reverse proxy forwarding requests to the API backend without CORS or third-party cookie restrictions.
3. **Backend Application Layer:** FastAPI (Python 3.13) containerized on Render Web Services, utilizing asyncpg connection poolers, Pillow image composition, and ReportLab PDF rendering.
4. **Database & Persistence Layer:** Managed PostgreSQL 16 on Supabase with 7 linear Alembic schema migrations.
5. **Cache & Queue Layer:** Upstash Managed Redis providing distributed sliding-window rate limiting.

---

### 5. Key Modules & Functional Description

#### Module 1: Authentication & Authorization Subsystem
- Argon2id password hashing (OWASP recommended 64MB memory cost).
- Short-lived JSON Web Token (JWT) access tokens paired with HttpOnly SameSite refresh token cookies.
- Server-side active refresh session revocation on logout.
- Strict multi-tenant project isolation (IDOR protection).

#### Module 2: Interactive Drag-and-Drop Canvas Template Studio
- Visual canvas built with Fabric.js supporting custom background images and scalable resolutions (e.g. 1920x1080 Full HD).
- Dynamic placeholder binding (`{{recipient_name}}`, `{{course_name}}`, `{{date}}`, `{{certificate_id}}`, `{{organization_name}}`, `{{qr_code}}`).
- Real-time typography styling (font family, font size, fill color, text alignment, layer ordering).

#### Module 3: Dataset Ingestion & Validation Pipeline
- High-performance streaming parser supporting CSV and Microsoft Excel (`.xlsx`) files.
- Automated column header detection and dynamic field mapping.
- Pre-flight data validation engine highlighting missing or malformed rows prior to certificate generation.

#### Module 4: High-Speed Batch Generation Engine
- Multi-threaded / asynchronous PDF and image generation powered by ReportLab and Pillow.
- Precision coordinate mapping matching canvas visual placements.
- High-resolution output generation with automatic cryptographic QR code stamping.

#### Module 5: Automated Bulk Mailer Subsystem
- Secure at-rest Fernet (AES-128-CBC) credential encryption for user-provided SMTP servers (Gmail, SendGrid, Amazon SES, Custom SMTP).
- Dynamic email body templating with personalized attachment delivery.
- Asynchronous dispatch queue with retry mechanisms and delivery state tracking (`pending`, `sent`, `failed`).

#### Module 6: Cryptographic Authenticity & Public Verification Portal
- Generation of 64-bit entropy verification identifiers (`CF-XXXXXXXXXXXXXXXX`) hashed via SHA-256.
- Constant-time hash validation (`hmac.compare_digest`) preventing timing attacks.
- Public, rate-limited verification portal presenting authenticated certificate details while enforcing strict privacy data minimization.

#### Module 7: Analytics, Audit Trail & Reporting Subsystem
- Project-level metric aggregation (total certificates generated, delivery success rate, verification attempts).
- Time-series trend analytics and paginated activity logging.
- One-click export of compliance audit reports in CSV format.

---

### 6. Hardware & Software Requirements

#### Hardware Requirements:
- **Processor:** 64-bit Multi-core Intel Core i3/i5/i7 or AMD Ryzen processor (2.0 GHz+).
- **RAM:** Minimum 8 GB RAM for local development; 512 MB – 2 GB RAM for production cloud containers.
- **Storage:** Minimum 10 GB SSD space for source code, dependencies, Docker images, and certificate asset storage.
- **Display:** 1366 × 768 minimum resolution (1920 × 1080 recommended for optimal canvas template designing).
- **Network:** High-speed internet connection (minimum 10 Mbps) for cloud API and database synchronization.

#### Software Requirements:
- **Operating System:** Windows 10/11, Linux (Ubuntu 20.04+), or macOS.
- **Backend Stack:** Python 3.11–3.13, FastAPI, Uvicorn, SQLAlchemy 2.0, Alembic, Pydantic v2, ReportLab, Pillow, QRCode, Argon2-cffi, Cryptography.
- **Frontend Stack:** Node.js (v18+ LTS), React 18, TypeScript 5.x, Vite 5.x, Tailwind CSS, Fabric.js, Material UI, Lucide React.
- **Database & Cache:** PostgreSQL 16 (Supabase Session Pooler) and Redis 6.0+ (Upstash Redis).
- **Cloud & Deployment:** Cloudflare Pages (with Pages Functions Edge Proxy), Render Container Web Service, Docker.

---

### 7. Security, Privacy & Data Protection
1. **Password Security:** Argon2id algorithm resistant to GPU brute-force attacks.
2. **Credential Privacy:** User SMTP passwords encrypted at rest using AES-128-CBC + HMAC-SHA256.
3. **Data Minimization:** Public verification endpoints only expose approved public fields, strictly filtering private recipient emails and internal system keys.
4. **Anti-Tampering:** Cryptographically bound QR verification codes with constant-time string comparison.
5. **Transport Security:** Strict Transport Security (HSTS), HTTPS enforcement, HttpOnly cookies, and strict CORS origin allowlists.

---

### 8. Expected Outcomes & Impact
- **99% Reduction in Manual Effort:** Generates and emails hundreds of certificates in under 60 seconds.
- **Zero Forgery Vulnerability:** Instant public QR verification guarantees authentic credential validation for universities, employers, and hackathons.
- **Enterprise-Grade Availability:** Cloud-native architecture deployed across global CDN edge nodes ensuring sub-100ms response times worldwide.

---

### 9. Conclusion
CertificateFlow provides a robust, scalable, and secure software solution to modern digital credentialing. By bridging interactive canvas design, automated batch document processing, secure bulk email delivery, and cryptographic verification into a single unified platform, CertificateFlow establishes a new standard for automated academic and institutional certificate management.
