# Database Schema Specification (DATABASE_SCHEMA.md)

**Project Name:** CertificateFlow  
**Engine:** PostgreSQL 16+  
**ORM:** SQLAlchemy 2.0 (Async) + Alembic Migrations  
**Version:** 1.0.0  
**Date:** September 4, 2026  

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ projects : "owns"
    users ||--o{ email_accounts : "configures"
    projects ||--o{ templates : "contains"
    projects ||--o{ recipients : "contains"
    projects ||--o{ campaigns : "executes"
    templates ||--o{ template_fields : "defines"
    campaigns ||--o{ certificates : "generates"
    campaigns ||--o{ email_logs : "records"
    recipients ||--o{ certificates : "receives"
    recipients ||--o{ email_logs : "targets"
    certificates ||--|| certificate_verifications : "authenticates"
    certificates ||--o{ email_logs : "attaches"

    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    email_accounts {
        uuid id PK
        uuid user_id FK
        varchar provider
        varchar host
        int port
        varchar username
        text encrypted_secret
        varchar from_name
        varchar from_email
        boolean is_default
        timestamp created_at
        timestamp updated_at
    }

    projects {
        uuid id PK
        uuid user_id FK
        varchar name
        text description
        varchar status
        timestamp created_at
        timestamp updated_at
    }

    templates {
        uuid id PK
        uuid project_id FK
        varchar name
        varchar file_path
        int width
        int height
        varchar orientation
        timestamp created_at
        timestamp updated_at
    }

    template_fields {
        uuid id PK
        uuid template_id FK
        varchar field_key
        varchar field_type
        float x
        float y
        float width
        float height
        jsonb typography
        int z_index
        timestamp created_at
    }

    recipients {
        uuid id PK
        uuid project_id FK
        varchar name
        varchar email
        jsonb data_json
        int row_number
        varchar validation_status
        text validation_error
        timestamp created_at
    }

    campaigns {
        uuid id PK
        uuid project_id FK
        uuid email_account_id FK
        varchar status
        int total_count
        int sent_count
        int failed_count
        varchar email_subject
        text email_body
        boolean attach_pdf
        boolean attach_png
        timestamp created_at
        timestamp completed_at
    }

    certificates {
        uuid id PK
        uuid campaign_id FK
        uuid recipient_id FK
        varchar certificate_number UK
        varchar file_path_png
        varchar file_path_pdf
        varchar status
        timestamp created_at
    }

    certificate_verifications {
        uuid id PK
        uuid certificate_id FK, UK
        varchar verification_code UK, INDEX
        boolean is_valid
        int verified_count
        timestamp last_verified_at
        timestamp created_at
    }

    email_logs {
        uuid id PK
        uuid campaign_id FK
        uuid recipient_id FK
        uuid certificate_id FK
        varchar status
        int attempts
        text last_error
        timestamp created_at
        timestamp updated_at
    }
```

---

## 2. Table Definitions & Constraints

### 2.1 `users`
Represents registered application accounts.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique user ID |
| `email` | `VARCHAR(255)` | `UNIQUE, NOT NULL, INDEX` | Account email address |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Argon2id password hash |
| `full_name` | `VARCHAR(150)` | `NOT NULL` | Display name of user |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Active account status |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Record creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Record update timestamp |

---

### 2.2 `email_accounts`
Stores user-configured SMTP credentials with encrypted passwords.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique email account ID |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE, INDEX` | Owner user ID |
| `provider` | `VARCHAR(50)` | `NOT NULL, DEFAULT 'smtp'` | Provider type (`smtp`, `gmail`, `outlook`) |
| `host` | `VARCHAR(255)` | `NOT NULL` | SMTP server host |
| `port` | `INTEGER` | `NOT NULL, DEFAULT 587` | SMTP port |
| `username` | `VARCHAR(255)` | `NOT NULL` | SMTP username / email |
| `encrypted_secret` | `TEXT` | `NOT NULL` | AES-256-GCM / Fernet encrypted SMTP password |
| `from_name` | `VARCHAR(150)` | `NOT NULL` | Display sender name |
| `from_email` | `VARCHAR(255)` | `NOT NULL` | Sender email address |
| `is_default` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Default sender toggle |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp |

---

### 2.3 `projects`
Workspaces grouping templates, recipient datasets, and generation campaigns.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique project ID |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE, INDEX` | Owner user ID |
| `name` | `VARCHAR(200)` | `NOT NULL` | Project title |
| `description` | `TEXT` | `NULL` | Optional description |
| `status` | `VARCHAR(50)` | `NOT NULL, DEFAULT 'draft'` | `draft`, `ready`, `completed` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Last modified timestamp |

---

### 2.4 `templates`
Certificate background graphics and canvas properties.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique template ID |
| `project_id` | `UUID` | `NOT NULL, FK -> projects(id) ON DELETE CASCADE, INDEX` | Parent project |
| `name` | `VARCHAR(200)` | `NOT NULL` | Template name |
| `file_path` | `VARCHAR(500)` | `NOT NULL` | Internal storage path of base image |
| `width` | `INTEGER` | `NOT NULL` | Image width in pixels |
| `height` | `INTEGER` | `NOT NULL` | Image height in pixels |
| `orientation` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'landscape'` | `landscape` or `portrait` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Last update timestamp |

---

### 2.5 `template_fields`
Coordinates, dynamic variable keys, and styling for elements on the certificate.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique field ID |
| `template_id` | `UUID` | `NOT NULL, FK -> templates(id) ON DELETE CASCADE, INDEX` | Parent template |
| `field_key` | `VARCHAR(100)` | `NOT NULL` | Variable key (e.g. `name`, `course`, `qr_code`) |
| `field_type` | `VARCHAR(50)` | `NOT NULL, DEFAULT 'text'` | `text`, `qr_code`, `date`, `custom` |
| `x` | `FLOAT` | `NOT NULL` | X coordinate on canvas |
| `y` | `FLOAT` | `NOT NULL` | Y coordinate on canvas |
| `width` | `FLOAT` | `NULL` | Bounding box width |
| `height` | `FLOAT` | `NULL` | Bounding box height |
| `typography` | `JSONB` | `NOT NULL` | Font family, size, weight, color, alignment, rotation |
| `z_index` | `INTEGER` | `NOT NULL, DEFAULT 0` | Stacking order |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp |

**`typography` JSONB Schema:**
```json
{
  "font_family": "Inter",
  "font_size": 36,
  "font_weight": "bold",
  "color": "#1E293B",
  "alignment": "center",
  "rotation": 0,
  "max_width": 600,
  "line_height": 1.2
}
```

---

### 2.6 `recipients`
Tabular recipient records imported from spreadsheets.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique recipient ID |
| `project_id` | `UUID` | `NOT NULL, FK -> projects(id) ON DELETE CASCADE, INDEX` | Parent project |
| `name` | `VARCHAR(200)` | `NOT NULL, INDEX` | Recipient full name |
| `email` | `VARCHAR(255)` | `NOT NULL, INDEX` | Recipient email address |
| `data_json` | `JSONB` | `NOT NULL, DEFAULT '{}'::jsonb` | Arbitrary spreadsheet column values |
| `row_number` | `INTEGER` | `NOT NULL` | Row index in original spreadsheet |
| `validation_status`| `VARCHAR(20)` | `NOT NULL, DEFAULT 'valid'` | `valid`, `invalid`, `skipped` |
| `validation_error` | `TEXT` | `NULL` | Specific issue description if invalid |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp |

**`data_json` JSONB Example:**
```json
{
  "course": "Python for Data Science",
  "date": "2026-09-04",
  "score": "98%",
  "instructor": "Dr. Smith",
  "organization": "Engineering College"
}
```

---

### 2.7 `campaigns`
Generation and email dispatch job instances.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique campaign ID |
| `project_id` | `UUID` | `NOT NULL, FK -> projects(id) ON DELETE CASCADE, INDEX` | Parent project |
| `email_account_id`| `UUID` | `NULL, FK -> email_accounts(id) ON DELETE SET NULL` | SMTP account used |
| `status` | `VARCHAR(50)` | `NOT NULL, DEFAULT 'draft'` | `draft`, `queued`, `processing`, `completed`, `failed` |
| `total_count` | `INTEGER` | `NOT NULL, DEFAULT 0` | Total recipients targeted |
| `sent_count` | `INTEGER` | `NOT NULL, DEFAULT 0` | Successfully sent count |
| `failed_count` | `INTEGER` | `NOT NULL, DEFAULT 0` | Failed send count |
| `email_subject` | `VARCHAR(300)` | `NULL` | Template email subject |
| `email_body` | `TEXT` | `NULL` | Template email body (markdown/html) |
| `attach_pdf` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Attach PDF file |
| `attach_png` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Attach PNG file |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Creation timestamp |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | Completion timestamp |

---

### 2.8 `certificates`
Individual rendered certificate records with physical file paths.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique certificate record ID |
| `campaign_id` | `UUID` | `NOT NULL, FK -> campaigns(id) ON DELETE CASCADE, INDEX` | Associated campaign |
| `recipient_id` | `UUID` | `NOT NULL, FK -> recipients(id) ON DELETE CASCADE, INDEX` | Associated recipient |
| `certificate_number`| `VARCHAR(100)`| `UNIQUE, NOT NULL, INDEX` | Human-readable code (e.g. `CERT-2026-X8F9A2`) |
| `file_path_png` | `VARCHAR(500)` | `NULL` | Storage path of generated PNG |
| `file_path_pdf` | `VARCHAR(500)` | `NULL` | Storage path of generated PDF |
| `status` | `VARCHAR(50)` | `NOT NULL, DEFAULT 'generated'` | `generated`, `failed` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp |

---

### 2.9 `certificate_verifications`
Public verification registry linking verification codes to certificates.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique verification record ID |
| `certificate_id` | `UUID` | `UNIQUE, NOT NULL, FK -> certificates(id) ON DELETE CASCADE` | Associated certificate |
| `verification_code`| `VARCHAR(64)` | `UNIQUE, NOT NULL, INDEX` | Random high-entropy public code |
| `is_valid` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Revocation status toggle |
| `verified_count` | `INTEGER` | `NOT NULL, DEFAULT 0` | Counter of public verification views |
| `last_verified_at` | `TIMESTAMPTZ` | `NULL` | Timestamp of last scan/view |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Creation timestamp |

---

### 2.10 `email_logs`
Audit log of individual recipient email dispatch attempts and errors.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique log ID |
| `campaign_id` | `UUID` | `NOT NULL, FK -> campaigns(id) ON DELETE CASCADE, INDEX` | Associated campaign |
| `recipient_id` | `UUID` | `NOT NULL, FK -> recipients(id) ON DELETE CASCADE, INDEX` | Targeted recipient |
| `certificate_id` | `UUID` | `NULL, FK -> certificates(id) ON DELETE SET NULL` | Attached certificate |
| `status` | `VARCHAR(50)` | `NOT NULL` | `queued`, `sent`, `failed`, `retrying` |
| `attempts` | `INTEGER` | `NOT NULL, DEFAULT 0` | Number of dispatch attempts made |
| `last_error` | `TEXT` | `NULL` | Sanitized error reason if failed |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp |

---

## 3. Database Indexing & Performance Strategy

1. **Ownership Filtering Index:** `CREATE INDEX idx_projects_user_id ON projects(user_id);`
2. **Fast Recipient Lookups:** `CREATE INDEX idx_recipients_project_id ON recipients(project_id);`
3. **Public Verification Query Index:** `CREATE UNIQUE INDEX idx_cert_verification_code ON certificate_verifications(verification_code);`
4. **Campaign Progress Aggregation:** `CREATE INDEX idx_email_logs_campaign_status ON email_logs(campaign_id, status);`
5. **JSONB Data Querying:** GIN index on `recipients.data_json` if dynamic filtering is needed: `CREATE INDEX idx_recipients_data_json ON recipients USING GIN (data_json);`
