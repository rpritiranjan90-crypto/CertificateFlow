"""Secure Certificate File Storage, Path Validation & ZIP Packaging Service."""
import io
import os
import re
import uuid
import zipfile
from typing import List, Optional, Tuple, Any
from fastapi import HTTPException, status

from app.core.config import settings
from app.core.logging import logger


def get_certificates_storage_root() -> str:
    """Returns canonical absolute path to generated certificates root directory."""
    root_dir = os.path.abspath(os.path.join(settings.UPLOAD_DIR, "..", "generated", "certificates"))
    os.makedirs(root_dir, exist_ok=True)
    return root_dir


def is_safe_certificate_path(file_path: str) -> bool:
    """Validates that a file path resides strictly inside the certificates storage root."""
    if not file_path:
        return False
    abs_path = os.path.abspath(file_path)
    root = get_certificates_storage_root()
    return abs_path.startswith(root)


def get_certificate_job_dir(project_id: uuid.UUID, job_id: uuid.UUID) -> str:
    """Returns canonical directory for a specific project generation job."""
    root = get_certificates_storage_root()
    job_dir = os.path.abspath(os.path.join(root, str(project_id), str(job_id)))
    if not job_dir.startswith(root):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid certificate storage path.",
        )
    os.makedirs(job_dir, exist_ok=True)
    return job_dir


def generate_safe_certificate_path(
    project_id: uuid.UUID, job_id: uuid.UUID, output_format: str = "pdf"
) -> str:
    """Generates a secure UUID-based file path for a newly rendered certificate."""
    ext = output_format.lower().lstrip(".")
    if ext not in {"pdf", "png"}:
        ext = "pdf"
    job_dir = get_certificate_job_dir(project_id, job_id)
    safe_filename = f"{uuid.uuid4().hex}.{ext}"
    target_path = os.path.abspath(os.path.join(job_dir, safe_filename))
    if not target_path.startswith(job_dir):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Security violation: Path escape detected.",
        )
    return target_path


def delete_certificate_file(file_path: Optional[str]) -> None:
    """Safely removes an individual certificate file from disk if it exists."""
    if not file_path:
        return
    try:
        abs_path = os.path.abspath(file_path)
        if is_safe_certificate_path(abs_path) and os.path.exists(abs_path):
            os.remove(abs_path)
            logger.info(f"Safely deleted certificate file: {abs_path}")
    except Exception as exc:
        logger.warning(f"Failed to delete certificate file {file_path}: {str(exc)}")


def sanitize_archive_filename(raw_name: str, fallback: str, ext: str) -> str:
    """Sanitizes certificate identifiers to safe ASCII filenames for ZIP archives."""
    cleaned = re.sub(r"[^\w\-_.]", "_", str(raw_name).strip())
    if not cleaned or cleaned.startswith("."):
        cleaned = fallback
    # Strip any directory separators to prevent zip-slip attacks
    cleaned = os.path.basename(cleaned)
    if not cleaned.lower().endswith(f".{ext}"):
        cleaned = f"{cleaned}.{ext}"
    return cleaned


def create_certificates_zip(
    certificates: List[Any],
) -> io.BytesIO:
    """Packages generated certificate files into an in-memory ZIP archive.
    
    Guarantees:
    - Only includes existing, valid files within storage root.
    - Prevents zip-slip by sanitizing arcname to base filename.
    - Deduplicates archive entry names if multiple certificates share names.
    """
    zip_buffer = io.BytesIO()
    used_arcnames = set()

    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
        for cert in certificates:
            file_path = getattr(cert, "file_path", None)
            if not file_path or not os.path.exists(file_path) or not is_safe_certificate_path(file_path):
                continue

            cert_id = getattr(cert, "certificate_id", "cert")
            recipient = getattr(cert, "recipient_name", "")
            ext = getattr(cert, "output_format", "pdf").lower()

            base_label = f"{cert_id}_{recipient}" if recipient else cert_id
            arcname = sanitize_archive_filename(base_label, fallback=f"certificate_{cert.id}", ext=ext)

            # Handle collision in arcnames
            counter = 1
            unique_arcname = arcname
            while unique_arcname in used_arcnames:
                name_part, ext_part = os.path.splitext(arcname)
                unique_arcname = f"{name_part}_{counter}{ext_part}"
                counter += 1

            used_arcnames.add(unique_arcname)
            zip_file.write(file_path, arcname=unique_arcname)

    zip_buffer.seek(0)
    return zip_buffer
