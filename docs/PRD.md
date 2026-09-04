# Product Requirements Document (PRD)

**Project Name:** CertificateFlow (Certificate Generator & Bulk Mailer)  
**Version:** 1.0.0 (V1 Scope)  
**Date:** September 4, 2026  
**Status:** Approved  
**Author:** Senior Engineering Team  

---

## 1. Executive Summary & Vision

**CertificateFlow** is a modern, reliable, and secure web application designed to allow colleges, teachers, student club organizers, training institutes, and small organizations to design certificate templates, import recipient spreadsheets, generate high-resolution certificates (PNG/PDF) with unique verification IDs, and dispatch them automatically via email with batch progress tracking and retry capabilities.

### The Core Product Rule
> **"Complexity belongs inside the software, not in front of the user."**

A non-technical user (such as a professor or event coordinator) must be able to complete the entire certificate generation and bulk emailing workflow effortlessly without needing to understand databases, APIs, SMTP configuration details, queues, JSON, or AI terminology.

---

## 2. Core User Promise & Primary Workflow

```
+-------------------+
|  UPLOAD TEMPLATE  | -> Upload PNG/JPG/WebP certificate background
+-------------------+
          |
          v
+-------------------+
| UPLOAD EXCEL/CSV  | -> Upload recipient list (.xlsx, .xls, .csv)
+-------------------+
          |
          v
+-------------------+
|    CHECK DATA     | -> Detect columns, auto-validate emails, preview rows
+-------------------+
          |
          v
+-------------------+
|      DESIGN       | -> Visual drag-and-drop dynamic variables ({{name}}, {{course}}, etc.)
+-------------------+
          |
          v
+-------------------+
|      PREVIEW      | -> Real-time preview with live sample recipient data
+-------------------+
          |
          v
+-------------------+
|     SEND TEST     | -> Verify email delivery by sending 1 test certificate to self
+-------------------+
          |
          v
+-------------------+
| GENERATE / EMAIL  | -> Asynchronous bulk generation & email dispatch with live progress
+-------------------+
          |
          v
+-------------------+
|    SEE RESULTS    | -> View campaign history, success/failure counts, retry failed records
+-------------------+
          |
          v
+-------------------+
| VERIFY CERTIFICATE| -> Public QR code / Certificate ID verification page
+-------------------+
```

---

## 3. Target Users & Personas

1. **College Teacher / Academic Coordinator**
   - *Goal:* Issue participation/merit certificates for seminars, guest lectures, and academic workshops.
   - *Pain point:* Manually copying 150 student names into Photoshop/Canva and emailing each individually.
2. **Student Event Organizer (Clubs & Hackathons)**
   - *Goal:* Rapidly distribute hundreds of winner and participant certificates after a college hackathon.
   - *Pain point:* Broken formatting, duplicate emails, and lack of verifiable authenticity.
3. **Training Institute / Course Instructor**
   - *Goal:* Generate verified course completion certificates with QR codes for batch graduates.
   - *Pain point:* Certificates being forged or difficult for employers to verify.
4. **Non-Technical Administrator**
   - *Goal:* Straightforward UI, clear error messages, and confidence that bulk sends will not fail silently.

---

## 4. Scope & Feature Boundaries

### 4.1 In Scope for V1
- **Authentication & User Management:** User registration, secure login with Argon2id password hashing, session/token management, and secure logout.
- **Project Management:** Create, rename, view, duplicate, and delete projects. Strict user ownership enforcement on all data.
- **Certificate Template Upload:** Support PNG, JPG, and WebP with strict file size, signature, and dimension validation.
- **Visual Certificate Designer:** Interactive Fabric.js canvas editor allowing users to place dynamic text fields (`{{name}}`, `{{course}}`, `{{date}}`, `{{certificate_id}}`, etc.), adjust typography (font family, size, weight, color, alignment, rotation), and reposition elements.
- **Spreadsheet Import & Data Validation:** Upload `.xlsx` / `.csv`, automatically detect column headers, map headers to template fields, and generate an immediate validation report highlighting missing values, malformed emails, and duplicates.
- **Real-Time Certificate Preview:** Instantly preview rendered certificates for any selected recipient before committing to bulk operations.
- **Certificate Generation Engine:** High-performance background rendering of high-resolution PNG and print-ready PDF certificates with unique verifiable Certificate IDs and embedded QR codes.
- **Email Template & Dispatcher:** Custom email subject and body editor with variable substitution (`{{name}}`), certificate attachment support, single test-email sending, and Redis-backed background dispatching.
- **Campaign Monitoring & Resilience:** Live batch progress tracker, bounded exponential backoff retries for transient SMTP failures, safe failure error summaries, and 1-click retry for failed recipients only.
- **Public QR Verification:** Standalone public verification webpage (`/verify/{verification_code}`) allowing employers/graduates to verify authenticity and inspect certificate details.
- **Optional AI Helpers (Graceful Fallback):** Optional AI email draft generator and AI column auto-mapping suggestions. (Core workflow works 100% without AI).

### 4.2 Out of Scope / Explicitly Rejected for V1
To maintain high reliability, security, and a realistic college-project scope, the following enterprise complexities are strictly omitted from V1:
- ❌ Payment gateways / Subscription billing plans
- ❌ Public template marketplace
- ❌ Multi-tenant organization hierarchies & complex RBAC
- ❌ Real-time collaborative multi-user editing
- ❌ Deep marketing analytics / open-tracking pixels
- ❌ Mobile native applications (UI will be desktop-optimized and responsive)
- ❌ Multiple simultaneous third-party transactional email providers (SMTP-first)
- ❌ Blockchain-based verification networks
- ❌ Microservices and Kubernetes orchestration

---

## 5. Non-Negotiable Product Principles

| Principle | Description |
| :--- | :--- |
| **Simple First** | A first-time user should intuitively know what action to take next without a technical manual. |
| **Professional UI** | Modern typography (Inter), calm curated color palette, clean visual hierarchy, and refined micro-interactions. |
| **No Technical Jargon** | Use clear human terms: say *"Email Settings"*, not *"SMTP Transport Layer Configuration"*. |
| **Safe Defaults & Preview** | Never allow a user to trigger bulk actions on hundreds of recipients without reviewing validation results and a test preview. |
| **Validate Early** | Highlight invalid emails, missing columns, and empty fields before certificate rendering or emailing begins. |
| **AI is Optional** | The entire system must function flawlessly if AI services are disabled or unavailable. |
| **Security by Design** | Passwords hashed with Argon2id, credentials encrypted at rest, strict tenant ownership checks, and sanitized file uploads. |

---

## 6. Functional Acceptance Criteria (Definition of Done)

1. **Authentication:** A user can register, log in, manage projects, and log out securely. User A cannot access User B's projects or assets.
2. **Template & Design:** A user can upload a certificate image, place dynamic fields, format text, and save the design template accurately.
3. **Data Ingestion:** A user can upload an Excel/CSV file with 10–500 rows, map columns, and receive a clear breakdown of valid vs. invalid rows.
4. **Rendering & Verification:** Certificates render accurately to PNG and PDF with unique QR codes that resolve to a functioning public verification page.
5. **Emailing:** Users can send a test email to verify credentials, then queue a bulk email batch with real-time status updates and failure isolation.
6. **Resilience:** If 2 out of 50 emails fail due to temporary network issues, the remaining 48 are sent successfully, and the 2 failed rows can be retried with one click.
