# Security Policy & Safe Development Standards (SECURITY.md)

**Project Name:** CertificateFlow  
**Version:** 1.0.0  
**Date:** September 4, 2026  
**Core Principle:** Security is an integrated project goal, not a post-launch checklist.  

---

## 1. Threat Model & Security Objectives

| Threat Category | Primary Risk | Mitigation & Technical Control |
| :--- | :--- | :--- |
| **Credential Theft** | Database compromise exposing passwords or SMTP secrets. | Passwords hashed using **Argon2id**; SMTP secrets encrypted at rest using **AES-256-GCM / Fernet**; secrets never returned via API or logs. |
| **Cross-Tenant Access** | User A inspecting or modifying User B's certificates or project data. | **Strict Ownership Enforcement**: Every SQL query and endpoint explicitly filters by authenticated `user_id`. |
| **Malicious Uploads** | Uploading PHP/executable files or oversized images to cause RCE or DoS. | Multi-tier file validation (extension whitelist, MIME check, magic byte signature check, 10MB size ceiling). |
| **Path Traversal** | Manipulating filename headers (e.g. `../../etc/passwd`) to read/write arbitrary system files. | Uploaded and rendered files are stored using generated **UUIDs**; raw user filenames are never used in filesystem paths. |
| **SQL Injection** | Attacker crafting malicious SQL queries through search or spreadsheet fields. | Exclusively use **SQLAlchemy ORM with parameterized queries**. Zero string-concatenated SQL queries. |
| **Email Abuse / Spam** | Malicious users weaponizing bulk emailer to send spam or phishing campaigns. | Restricted batch sizes, mandatory test email before campaign launch, explicit user confirmation, and per-user rate limits. |
| **Brute-Force Enumeration** | Attackers guessing verification codes or user passwords. | Rate limiting on `/api/v1/auth/login` and `/api/v1/verify/{code}`; high-entropy verification codes. |
| **XSS & Injection** | Injecting malicious JavaScript inside spreadsheet cells or template variables. | React's default DOM escaping; sanitized HTML email templates using `bleach` or standard text templating. |

---

## 2. Cryptography & Authentication Standards

### 2.1 Password Hashing
- Algorithm: **Argon2id** (via `passlib[argon2]`).
- Minimum password length: 8 characters (must contain numbers and letters).
- Plaintext passwords are never logged, persisted, or echoed back in responses.

### 2.2 Token & Session Lifecycle
- JSON Web Tokens (JWT) signed with `HS256` or `RS256`.
- Access Token Lifespan: 15–30 minutes.
- Refresh Tokens: Secure, HTTP-Only, SameSite cookies or protected authorization headers.
- Logout: Invalidate tokens and clear client-side state.

### 2.3 Secret Encryption at Rest
- User-provided SMTP passwords stored in `email_accounts.encrypted_secret` are encrypted using symmetric AES-256-GCM or Fernet encryption.
- Encryption key is derived from an environment variable (`ENCRYPTION_KEY`) and never committed to source control.
- Decryption occurs strictly in-memory within the background worker at the exact moment of SMTP connection.
- Decrypted credentials are never serialized in API responses (`email_accounts` schema masks secrets with `********`).

---

## 3. Safe File Handling & Storage Rules

```
+-------------------+      MIME & Magic Bytes Check
| Incoming Upload   | ----------------------------------> [ Allowed: image/png, image/jpeg, image/webp ]
+-------------------+                                      [ Max Size: 10 MB ]
          |
          v Pass
+-------------------+
|  Generate UUID4   | -> Destination: /uploads/templates/{uuid4}.png
+-------------------+    (Original untrusted filename is stored only as display metadata in DB)
```

1. **Storage Isolation:** Uploads are stored in isolated directories outside the web server's public root.
2. **Access Control:** Files are served only through authenticated FastAPI streaming endpoints (`/api/v1/templates/{id}/image`) that verify user ownership, or via temporary signed URLs.
3. **MIME Verification:** Verify the actual file header magic bytes using `python-magic` or Pillow image verification, not just the file extension.

---

## 4. Safe Coding & Agent Rules

- **No TLS Bypass:** Never disable TLS/SSL certificate verification (`verify=False` or `InsecureRequestWarning` bypass is strictly prohibited).
- **No Secret Logging:** Configure Python `logging` to sanitize authorization headers, passwords, tokens, and encryption keys.
- **Safe Error Messages:** Backend error handlers return user-friendly descriptions (e.g., *"Invalid username or password"*) without dumping database stack traces or internal server paths.
- **Destructive Commands:** No destructive filesystem commands (`rm -rf *`, `DROP DATABASE`) should ever be automated without explicit guardrails.
