# Comprehensive Test Plan (TEST_PLAN.md)

**Project Name:** CertificateFlow  
**Test Frameworks:** Pytest (Backend API & Unit), Vitest / React Testing Library (Frontend)  
**Version:** 1.0.0  
**Date:** September 4, 2026  

---

## 1. Test Strategy Matrix

| Test Level | Scope & Components | Tool / Runner | Key Assertions |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | Variable parser, email validation regex, certificate ID generation, QR payload builder. | `pytest` | `render_string("Hello {{name}}", {"name": "Bob"}) == "Hello Bob"`<br>Malformed emails rejected; unique IDs have sufficient entropy. |
| **API Integration** | Authentication, User Ownership checks, Project CRUD, Recipient import/validation, Campaign transitions. | `pytest` + `httpx.AsyncClient` | User B cannot view User A's projects (HTTP 404/403).<br>Valid tokens allow authorized CRUD; invalid tokens return 401. |
| **Frontend UI** | Form validation, wizard step guards, canvas properties updates, empty states. | `vitest` + `react-testing-library` | Wizard blocks progress if required template or data is missing.<br>Validation error table displays exact row issue. |
| **Pipeline Integration**| File Upload -> Data Ingest -> Pillow/PDF Rendering -> QR Generation -> Verification Endpoint. | Automated Python script | Rendered PDF exists, valid format, QR code in PDF scans to correct verification URL. |
| **Failure & Recovery** | SMTP server outage, duplicate batch start, partial batch recovery. | `pytest` / Mock SMTP | Failed emails marked `FAILED` with safe error text; "Retry Failed" re-queues only failed rows. |
| **Security Audits** | Oversized uploads, invalid MIME types, path traversal attacks, rate limits. | `pytest` security suite | Uploading `.exe` or `../../malicious.png` is rejected with HTTP 400/422. |

---

## 2. Automated Test Specifications

### 2.1 Backend Unit & API Test Suite (`backend/tests/`)
1. `test_auth.py`:
   - Register new user -> HTTP 201 + User profile.
   - Duplicate email registration -> HTTP 400 (`Email already registered`).
   - Login with valid password -> HTTP 200 + JWT access token.
   - Login with invalid password -> HTTP 401 (`Invalid email or password`).
2. `test_projects_isolation.py`:
   - Create project as User 1.
   - Request project details as User 2 -> Expect HTTP 404 Not Found (Strict multi-tenant security).
   - Update project as User 2 -> Expect HTTP 404 Not Found.
3. `test_validation_engine.py`:
   - Ingest CSV with valid emails -> 100% valid status.
   - Ingest CSV with missing names and bad emails -> Returns exact row numbers and error descriptions.
   - Duplicate email detection -> Flags second occurrence within batch.
4. `test_rendering_engine.py`:
   - Pillow text drawing with TrueType font placement.
   - QR code generation and verification URL embedding.
   - ReportLab PDF compilation with vector text and embedded images.
5. `test_campaign_retry.py`:
   - Mock SMTP failure on 2 of 5 recipients.
   - Assert Campaign status = `completed_with_errors`.
   - Trigger retry endpoint -> Assert only 2 failed recipients are re-queued and processed.

---

## 3. End-to-End Minimum Demo Test Script

This script validates the complete application workflow from scratch during milestone reviews and final project presentation.

```
[ Step 1: Create Project ]
  -> Log into application.
  -> Click "+ New Project" -> Name: "Python Workshop 2026".

[ Step 2: Upload Certificate Template ]
  -> Drag and drop landscape template background (1920x1080 PNG).
  -> Inspect dimensions: App displays "1920 x 1080 px".

[ Step 3: Ingest Recipient Data ]
  -> Upload 10-row spreadsheet with 9 valid rows and 1 invalid row (missing name or bad email).
  -> Validation summary appears: "9 Valid Recipients, 1 Issue Found".
  -> Click "Skip invalid row and proceed".

[ Step 4: Design Certificate ]
  -> Add {{name}} variable chip -> Position centered at (960, 450), Font: Playfair Display 48pt, Color: #1E293B.
  -> Add {{course}} variable chip -> Position at (960, 560), Font: Inter 24pt.
  -> Enable "Verification QR Code" -> Place in bottom-right corner at (1650, 850).
  -> Click "Save Design".

[ Step 5: Live Preview ]
  -> Open Preview Carousel -> Flip through Alice, Bob, and Charlie certificates with real data and QR codes.

[ Step 6: Test Email Dispatch ]
  -> Navigate to Email Step -> Configure SMTP (or Mailpit dev server).
  -> Click "Send Test Email to Me" -> Verify immediate inbox arrival with PDF attachment.

[ Step 7: Bulk Generation & Send ]
  -> Click "Generate & Send All 9 Certificates".
  -> Watch live progress bar reach 100% (9 Sent, 0 Failed).

[ Step 8: Verify QR Code Authenticity ]
  -> Open one of the generated PDF certificates.
  -> Scan QR code or copy verification link (`/verify/CERT-2026-XXXXXX`).
  -> Public verification page loads and confirms "VERIFIED AUTHENTIC CERTIFICATE" with recipient name and date.

[ Step 9: Failure & Retry Simulation ]
  -> Intentionally configure bad SMTP port -> Trigger 3-person test batch.
  -> App records failures safely without crashing -> Correct port -> Click "Retry Failed".
  -> Verify all 3 re-send successfully.
```
