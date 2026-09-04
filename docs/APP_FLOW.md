# Application Flow & Screen-by-Screen Journey (APP_FLOW.md)

**Project Name:** CertificateFlow  
**Version:** 1.0.0  
**Date:** September 4, 2026  

---

## 1. High-Level Navigation & State Machine

```mermaid
stateDiagram-v2
    [*] --> Unauthenticated: Open App
    Unauthenticated --> Login: Enter Credentials
    Unauthenticated --> Register: Create Account
    Login --> Dashboard: Auth Success
    Register --> Dashboard: Registration Success

    Dashboard --> ProjectWizard: Click "+ New Project" / Open Project
    Dashboard --> AccountSettings: Manage SMTP / Profile
    
    state ProjectWizard {
        [*] --> Step1_Template: Upload / Inspect Background
        Step1_Template --> Step2_Data: Next (Template Valid)
        Step2_Data --> Step3_Designer: Next (Data Validated)
        Step3_Designer --> Step4_Email: Next (Fields Saved)
        Step4_Email --> Step5_Review: Next (Email Configured)
        Step5_Review --> Step6_Dispatch: Trigger Generation/Email
        
        Step2_Data --> Step1_Template: Back
        Step3_Designer --> Step2_Data: Back
        Step4_Email --> Step3_Designer: Back
        Step5_Review --> Step4_Email: Back
    }

    Step6_Dispatch --> CampaignResults: Progress Completes
    CampaignResults --> Dashboard: Return to Projects
    CampaignResults --> CampaignResults: Retry Failed Recipients

    [*] --> PublicVerification: Scan QR / Enter Code (/verify/:code)
```

---

## 2. Screen-by-Screen User Journey

### Screen 1: Authentication (`/login` & `/register`)
- **Visuals:** Minimalist, centered card layout with brand logo, tagline (*"Simple, secure certificates and bulk emailing"*), email and password fields.
- **Actions:**
  - `Sign In` / `Create Account` toggle.
  - Client-side validation: email syntax, password minimum length (8 characters).
  - Feedback: Inline error alerts for invalid credentials or existing accounts.
  - Safe session initialization storing short-lived JWT with HTTP-only refresh tokens.

---

### Screen 2: Dashboard (`/dashboard`)
- **Header:** Brand logo, active user badge, SMTP status indicator (Green = Configured, Gray = Not Set), Logout button.
- **Main View:**
  - Header with prominent button: `+ New Project`.
  - Search bar and sorting (Recent, Alphabetical).
  - Responsive Grid of Project Cards:
    - Project Name and optional description.
    - Status badge (`Draft`, `Ready`, `Completed`, `Partial Failure`).
    - Recipient count (e.g., *"150 recipients"*).
    - Last updated timestamp (e.g., *"Updated 2 hours ago"*).
    - Quick actions menu: `Open`, `Duplicate`, `Delete` (with confirmation modal).
  - **Empty State:** Friendly illustration with *"No projects yet. Click '+ New Project' to get started in seconds."*

---

### Screen 3: Project Creation Wizard (`/projects/:id/wizard`)

The wizard provides a persistent **Step Indicator Header** showing:
1. `Certificate` -> 2. `Recipient Data` -> 3. `Design` -> 4. `Email` -> 5. `Review` -> 6. `Generate & Send`

---

#### Step 1: Certificate Template Upload (`.../step-1`)
- **Component:** Large drag-and-drop file dropzone.
- **Allowed Formats:** `.png`, `.jpg`, `.jpeg`, `.webp` (Max size: 10 MB).
- **Behavior:**
  - Immediate client preview upon drop.
  - Inspects and displays image dimensions (e.g., `1920 x 1080 px (Landscape)` or `A4 (300 DPI)`).
  - Re-upload / change background button.
- **Primary Action:** `Save & Continue to Recipient Data` (Disabled until image is uploaded).

---

#### Step 2: Recipient Data & Validation (`.../step-2`)
- **Component:**
  - Spreadsheet dropzone supporting `.xlsx`, `.xls`, `.csv`.
  - Downloadable sample template (`sample_recipients.xlsx`) with standard columns (`Name`, `Email`, `Course`, `Date`, `Score`).
- **Processing & Immediate Validation:**
  - SheetJS parses file in-browser and sends payload to backend validation endpoint.
  - **Validation Summary Banner:**
    - 🟢 *148 Valid rows ready*
    - 🔴 *2 Rows have errors (1 invalid email format, 1 missing name)*
  - **Interactive Data Table:**
    - Highlights problem cells in soft red.
    - Quick toggle: `Skip invalid rows automatically` OR `Fix inline in table`.
    - Column Mapping Selector: Match spreadsheet columns to standard variables (`Name` -> `{{name}}`, `Email` -> `Recipient Email`).
- **Primary Action:** `Continue to Designer` (Enabled once 0 unhandled errors remain).

---

#### Step 3: Visual Canvas Designer (`.../step-3`)
- **Layout:**
  - **Left Sidebar (Variables & Elements):**
    - Detected spreadsheet dynamic variables chips: `{{name}}`, `{{course}}`, `{{date}}`, `{{score}}`.
    - System variables chips: `{{certificate_id}}`, `{{issue_date}}`.
    - QR Code Element toggle (`Embed Verification QR Code`).
    - `+ Add Custom Text` button.
  - **Center Viewport:**
    - Interactive Fabric.js Canvas rendering the uploaded certificate template.
    - Drag, resize, rotate, and snap-to-center guidelines for placed text blocks and QR codes.
  - **Right Sidebar (Typography & Properties):**
    - Active object controls: Font Family (Inter, Roboto, Playfair Display, Montserrat, Cinzel, Oswald), Font Size (px / slider), Font Weight (Regular, Bold, Medium), Color Picker (hex / presets), Text Alignment (Left, Center, Right), Rotation Angle, Position coordinates (`X`, `Y`).
- **Primary Action:** `Save Design & Continue to Email` (Saves layout JSON to database).

---

#### Step 4: Email Configuration & Test Send (`.../step-4`)
- **Component:**
  - **Email Details Form:**
    - `Sender Name` (e.g., *"National Coding Institute"*).
    - `Reply-To Email`.
    - `Subject Line` with dynamic variable support (e.g., *"Congratulations {{name}}! Your Certificate for {{course}} is ready"*).
    - `Email Body Editor` (Clean WYSIWYG / Markdown with variable tags `{{name}}`, `{{course}}`, `{{certificate_id}}`).
    - `Attachment Format`: Checkboxes for `PDF Document` (recommended) and `PNG Image`.
  - **Email Account / SMTP Setup:**
    - Provider presets (Gmail App Password, Outlook, Custom SMTP, or Local Mailpit for testing).
    - Host, Port, Username, Password (saved securely, encrypted).
  - **Test Email Trigger:**
    - Input: `Send test certificate to: [ current_user@college.edu ]`.
    - Button: `Send Test Email Now`.
    - Feedback: Immediate toast notification (Green: *"Test email delivered successfully!"* | Red: *"SMTP Connection Failed: Bad credentials"*).
- **Primary Action:** `Proceed to Review`.

---

#### Step 5: Final Review & Batch Preview (`.../step-5`)
- **Summary Checklist Card:**
  - ✅ Template: `Certificate of Completion (1920x1080)`
  - ✅ Recipients: `148 ready to send (2 skipped)`
  - ✅ Design: `4 dynamic fields placed + 1 QR code`
  - ✅ Email Subject: `Your {{course}} Certificate`
  - ✅ SMTP Connection: `Verified (mail.college.edu:587)`
- **Interactive Live Preview Carousel:**
  - Flip through real recipient certificates (e.g., preview for *Row 1: Alice Johnson*, *Row 2: Bob Smith*) with actual text and QR codes rendered.
- **Action Buttons:**
  - `Generate Certificates Only (Download ZIP)`
  - `Generate & Email All 148 Recipients` (Primary highlighted button).

---

#### Step 6: Generation & Bulk Dispatch Progress (`.../step-6`)
- **Real-Time Live Monitor:**
  - Overall Progress Bar (`65% - 96 of 148 processed`).
  - Metric counters:
    - 🟢 **Sent:** 94
    - 🟡 **In Progress / Queued:** 52
    - 🔴 **Failed:** 2
  - Live log feed streaming status:
    - `[14:02:10] Alice Johnson (alice@example.com) -> Certificate Generated -> Email Sent`
    - `[14:02:12] Bob Smith (bob@example.com) -> Certificate Generated -> Email Sent`
  - Background resilience: If user closes the browser, the job continues safely in the background worker.

---

### Screen 4: Campaign Results & Error Recovery (`/campaigns/:id`)
- **Overview Card:** Final delivery rates (e.g., *"146 of 148 Delivered Successfully"*), duration, timestamp.
- **Downloads:**
  - `Download All Certificates (ZIP)`
  - `Download Delivery Audit Report (CSV)`
- **Failed Recipients Table (if any):**
  - Displays recipient name, email, failure reason (e.g., *"SMTP 550 Mailbox does not exist"* or *"Temporary network timeout"*).
  - Action Button: `Retry 2 Failed Recipients` (Re-queues only the failed subset without re-emailing successful recipients).

---

### Screen 5: Public Certificate Verification (`/verify/:verification_code`)
- **Audience:** Employers, students, public scanning the certificate QR code.
- **Visuals:** Clean, responsive, publicly accessible verification page (no login required).
- **Display:**
  - 🟢 **Status Badge:** `VERIFIED AUTHENTIC CERTIFICATE`
  - **Recipient Name:** *Alice Johnson*
  - **Certificate Title / Event:** *Advanced Python Workshop 2026*
  - **Issued By:** *Department of Computer Science, Engineering College*
  - **Issue Date:** *September 4, 2026*
  - **Certificate ID:** `CERT-2026-X8F9A2`
  - **Embedded High-Res Preview / PDF Download Link**
- **Invalid / Tampered Code State:**
  - 🔴 **Status Badge:** `INVALID OR UNRECOGNIZED CERTIFICATE`
  - Message: *"The verification code entered does not match any certificate issued by this institution."*
