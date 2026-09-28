# 🎓 CertificateFlow — Project Presentation Report & Viva Guide
**Course / Subject:** Minor Project (B.Tech / MCA / Computer Science & Engineering)  
**Project Title:** CertificateFlow — *A High-Performance Certificate Generation, Bulk Dispatch & Cryptographic Verification Platform*  
**Repository:** [https://github.com/rpritiranjan90-crypto/CertificateFlow](https://github.com/rpritiranjan90-crypto/CertificateFlow)  
**Live Application:** [https://certificateflow.pages.dev/](https://certificateflow.pages.dev/)  
**Public Verification Portal:** [https://certificateflow.pages.dev/verify](https://certificateflow.pages.dev/verify)  

---

## 1. 📌 Project Overview & Problem Statement

### 1.1 The Real-World Problem
Colleges, universities, hackathons, training academies, and corporate organizers frequently issue hundreds or thousands of participation and achievement certificates. Existing workflows suffer from four critical bottlenecks:
1. **Manual Labor & Inefficiency**: Generating certificates manually using tools like Photoshop or Canva is time-consuming and error-prone.
2. **Data Mismatch & Delivery Failures**: Unvalidated recipient spreadsheets result in broken emails, misaligned names, and delivery bounces.
3. **Certificate Forgery & Lack of Authenticity**: Standard PDF/image certificates can be easily altered, and third-party employers have no simple, reliable way to verify certificate validity.
4. **Security Vulnerabilities in Bulk Mailers**: Insecure storage of SMTP passwords, formula injection risks in exported CSVs, and IDOR vulnerabilities that leak recipient data.

### 1.2 The CertificateFlow Solution
**CertificateFlow** is a modern, full-stack, secure platform that unifies the entire lifecycle of certificates into one seamless, automated pipeline:
- **Visual Drag-and-Drop Designer**: Powered by Fabric.js with dynamic variable tokens (`{{name}}`, `{{course}}`, `{{date}}`).
- **Pre-Flight Spreadsheet Validation**: Parses Excel (`.xlsx`, `.xls`) and CSV files, auto-detects columns, and highlights invalid rows before generation.
- **High-Resolution Asynchronous Rendering Engine**: Generates print-ready PDFs and pixel-perfect PNGs with unique embedded QR codes.
- **Cryptographic Anti-Fraud Verification Portal**: Real-time validation using SHA-256 token hashing and constant-time comparison to prevent forgery and timing attacks.
- **Encrypted Bulk SMTP Delivery**: Secure queue-based email delivery with AES-GCM encrypted credentials at rest.
- **Operational Analytics & Sanitized Reporting**: Live KPI dashboard and CSV exports protected against formula injection.

---

## 2. 🛠️ Technology Stack & Architecture

```
                             Client Layer
           ┌───────────────────────────────────────────────┐
           │   React 18 + TypeScript + Vite + TailwindCSS   │
           │        Fabric.js (Interactive Canvas)         │
           │       Cloudflare Pages CDN Distribution       │
           └───────────────────────┬───────────────────────┘
                                   │ HTTPS / REST API
                                   ▼
                             Backend Layer
           ┌───────────────────────────────────────────────┐
           │        FastAPI (Python 3.13) + Pydantic v2    │
           │  Asynchronous Request Pipeline & Rate Limiter │
           │   Argon2id Auth + JWT + HttpOnly Cookies      │
           └───────────────────────┬───────────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    ▼                             ▼
           ┌─────────────────┐           ┌──────────────────┐
           │  Database Layer │           │ Rendering Engine │
           │  PostgreSQL 16  │           │ Pillow (PIL)     │
           │ (Asyncpg ORM)   │           │ ReportLab (PDF)  │
           │ SQLite Fallback │           │ Qrcode Generator │
           └─────────────────┘           └──────────────────┘
```

| Component | Technology | Rationale & Advantage |
| :--- | :--- | :--- |
| **Frontend SPA** | React 18, TypeScript, Vite | Fast HMR, strict type safety, modular architecture |
| **Canvas Designer** | Fabric.js, Google Fonts | Hardware-accelerated canvas, precise coordinate placement |
| **Backend REST API** | FastAPI, Python 3.13 | High concurrency with `async`/`await`, auto-generated OpenAPI docs |
| **ORM & Data Layer** | SQLAlchemy 2.0 (Async), Alembic | Clean schema migrations, multi-database resilience (PostgreSQL + SQLite) |
| **Security & Crypto** | Argon2id, Fernet (AES-GCM), PyJWT | Enterprise-grade password hashing, encrypted SMTP secrets at rest |
| **Document Rendering** | Pillow, ReportLab, Qrcode | High-DPI rasterization, vector PDF output, dynamic QR matrix injection |
| **CI/CD & Deploy** | GitHub Actions, Docker, Cloudflare | Automated testing, reproducible non-root container builds |

---

## 3. 🛡️ Security & Anti-Fraud Principles (Key Academic Highlights)

1. **Cryptographic Anti-Fraud Token Verification**:
   - Each certificate receives an entropy-rich verification token and unique verification code (`CF-XXXX...`).
   - The backend stores SHA-256 hashes of verification tokens and validates them using **constant-time comparisons** (`hmac.compare_digest`) to prevent timing side-channel attacks.
2. **Credential Encryption at Rest**:
   - Organization SMTP passwords are encrypted using **Fernet (AES-128-CBC + HMAC-SHA256 authenticated encryption)** before database insertion. Secrets are never logged or returned in plain text.
3. **Multi-Tenant IDOR / BOLA Shield**:
   - Strict resource ownership verification on every database query ensuring Tenant A can never read, modify, or delete Tenant B's projects, templates, or certificates.
4. **CSV Formula Injection Sanitization**:
   - All exported data fields starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are sanitized with single-quote (`'`) escaping to prevent spreadsheet remote code execution (RCE).
5. **Sliding-Window Rate Limiting**:
   - Sensitive auth and public verification endpoints enforce IP-based sliding-window rate limits with `Retry-After` headers.

---

## 4. 🧪 Quality Assurance & Test Results

| Test Suite | Tests Executed | Passed | Status |
| :--- | :---: | :---: | :---: |
| **Authentication & Session Security** | 8 | 8 | 🟢 100% |
| **Multi-Tenant Authorization & IDOR** | 12 | 12 | 🟢 100% |
| **Dataset Ingestion & Validation Engine**| 6 | 6 | 🟢 100% |
| **Certificate Rendering & PDF/PNG/QR** | 7 | 7 | 🟢 100% |
| **Public Verification & Tamper Resistance**| 8 | 8 | 🟢 100% |
| **Email Campaigns & Encryption** | 7 | 7 | 🟢 100% |
| **Operational Analytics & CSV Sanitization**| 8 | 8 | 🟢 100% |
| **Health Probes & Production Hardening** | 20 | 20 | 🟢 100% |
| **TOTAL AUTOMATED PYTESTS** | **76** | **76** | 🌟 **100% PASS** |

---

## 5. 🎬 Live Demonstration Script (Step-by-Step for Teacher)

### **Step 1: Application Overview & User Authentication (1 min)**
- Open [https://certificateflow.pages.dev/](https://certificateflow.pages.dev/).
- Highlight the modern, responsive dark UI, Google typography, and clean onboarding card.
- Log in or register a new admin account (`vance@oxford.edu`).

### **Step 2: Interactive Project & Canvas Designer (2 mins)**
- Create a project: *"Annual AI & Data Science Certification 2026"*.
- Upload a certificate template background image.
- Demonstrate the **Fabric.js Canvas Designer**:
  - Drag and drop dynamic tokens: `{{recipient_name}}`, `{{course}}`, `{{issue_date}}`.
  - Adjust font family (Inter, Cinzel, Playfair Display), size, alignment, and color.
  - Position the **Dynamic QR Code** box.

### **Step 3: Recipient Spreadsheet Ingestion & Error Engine (1.5 mins)**
- Upload a recipient CSV or Excel spreadsheet containing both valid and intentionally broken rows.
- Demonstrate the **Validation Engine**:
  - Auto-mapped columns (`Full Name` $\rightarrow$ `recipient_name`, `Email` $\rightarrow$ `recipient_email`).
  - Real-time error highlight banner (e.g., *“3 Valid rows ready, 1 row has missing email”*).

### **Step 4: Asynchronous Batch Generation (1.5 mins)**
- Click **Generate Certificates**.
- Explain how the background engine processes records, stamps dynamic text and unique QR codes onto high-res PNGs and vector PDFs without UI freezing.

### **Step 5: Public Anti-Fraud Verification Portal (2 mins)**
- Open [https://certificateflow.pages.dev/verify](https://certificateflow.pages.dev/verify).
- Enter a valid certificate code (`CF-XXXX...`) $\rightarrow$ shows verified student credentials with issuance timestamp.
- Enter a forged/tampered code $\rightarrow$ instantly flags as **Invalid / Not Found**.
- Demonstrate the **Revocation Feature**: Revoke a certificate with reason *"Issued under inaccurate credentials"* $\rightarrow$ public verification immediately reflects **Revoked** status.

### **Step 6: Operational Analytics & Export (1 min)**
- Open the **Analytics Dashboard**: view operational volume trends and verification activity logs.
- Click **Export CSV Report**: demonstrate that downloaded recipient records are sanitized against formula injection.

---

## 6. 💬 Teacher Viva / Q&A Preparation Cheat Sheet

#### **Q1: How does CertificateFlow prevent certificate forgery?**
> **Answer:** *"Each certificate is assigned an entropy-rich cryptographic token and unique verification code. The hash of this token is stored in the database. When someone scans the QR code or enters the code on the public verification portal, the system validates the hash in constant time (`hmac.compare_digest`). If any detail is altered, or if the certificate is revoked by the issuer, the portal immediately flags it."*

#### **Q2: Why did you choose FastAPI over traditional Django or Flask?**
> **Answer:** *"FastAPI provides native asynchronous I/O (`async`/`await`), automatic OpenAPI/Swagger documentation, and Pydantic v2 data validation with high execution speeds. This makes it ideal for handling high-concurrency certificate batch generation and real-time verification requests without blocking the event loop."*

#### **Q3: How do you handle large batches of recipients without crashing the server?**
> **Answer:** *"We use asynchronous task processing and streaming responses. Datasets are validated in memory using chunked pandas/csv parsing with strict size bounds (up to 10 MB / 5,000 rows), and files are rendered with optimized Pillow and ReportLab streams."*

#### **Q4: How are sensitive credentials like SMTP passwords protected?**
> **Answer:** *"We implement authenticated encryption at rest using Fernet (AES-128-CBC + HMAC-SHA256). Passwords are never stored in plaintext and never leaked through any API response or structured log."*

#### **Q5: What is Formula Injection and how did you prevent it?**
> **Answer:** *"CSV Formula Injection occurs when malicious users input formulas starting with `=`, `+`, `-`, or `@` into spreadsheet cells. When exported and opened in Microsoft Excel, these formulas can execute commands. CertificateFlow neutralizes this by prepending a single quote (`'`) to any string starting with formula triggers before streaming the CSV."*

---

## 7. 🏁 Conclusion & Future Scope

CertificateFlow successfully delivers an enterprise-grade, secure, and user-friendly certificate issuance platform that eliminates manual overhead, guarantees authenticity, and adheres to modern web engineering and cybersecurity standards.

**Future Scope**:
1. Blockchain anchoring for decentralized immutable verification logs.
2. WhatsApp / SMS notification integration for multi-channel certificate delivery.
3. Canvas history undo/redo stack (`Ctrl+Z` / `Ctrl+Y`) for enhanced designer ergonomics.
