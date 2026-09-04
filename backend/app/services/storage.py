"""Secure File Storage & Image Validation Service."""
import io
import os
import uuid
from typing import Tuple, Optional
from fastapi import UploadFile, HTTPException, status
from PIL import Image, UnidentifiedImageError

from app.core.config import settings
from app.core.logging import logger

# Security limits
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_MIME_TYPES = {"image/png", "image/jpeg", "image/webp"}
MAX_FILE_SIZE_BYTES = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024  # 10 MB
MAX_DIMENSION = 5000  # Max 5000x5000 px


def get_templates_upload_dir() -> str:
    """Returns absolute path to the templates upload directory, ensuring it exists."""
    target_dir = os.path.abspath(os.path.join(settings.UPLOAD_DIR, "templates"))
    os.makedirs(target_dir, exist_ok=True)
    return target_dir


async def validate_and_save_background_image(
    file: UploadFile,
) -> Tuple[str, int, int]:
    """Validates uploaded image headers, dimensions, and saves it safely using a UUID filename.

    Returns:
        Tuple[file_path, width, height]
    """
    # 1. Filename & Extension Check
    filename = file.filename or ""
    _, ext = os.path.splitext(filename.lower())
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image format '{ext}'. Allowed formats: PNG, JPG, WebP.",
        )

    # 2. MIME Type Check
    if file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid MIME type '{file.content_type}'. Must be image/png, image/jpeg, or image/webp.",
        )

    # 3. Read Content & Size Check
    content = await file.read()
    if len(content) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds maximum allowed limit of {settings.MAX_UPLOAD_SIZE_MB}MB.",
        )

    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    # 4. Deep Image Content & Dimension Validation via Pillow
    try:
        image_stream = io.BytesIO(content)
        with Image.open(image_stream) as img:
            img.verify()  # Verify image header magic bytes
            width, height = img.size
            img_format = (img.format or "").upper()

        # Re-open stream for format verification since verify() closes image stream state
        image_stream.seek(0)
        with Image.open(image_stream) as img:
            width, height = img.size

            if img_format not in {"PNG", "JPEG", "WEBP"}:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Corrupted or invalid image structure (detected format: {img_format}).",
                )

            if width > MAX_DIMENSION or height > MAX_DIMENSION:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Image dimensions ({width}x{height}) exceed maximum allowed {MAX_DIMENSION}x{MAX_DIMENSION}px.",
                )

            if width < 100 or height < 100:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Image dimensions ({width}x{height}) are too small for a certificate template.",
                )

    except (UnidentifiedImageError, SyntaxError, ValueError) as exc:
        logger.warning(f"Malicious or corrupted image upload rejected: {str(exc)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file is not a valid image or is corrupted.",
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Unexpected error inspecting image: {str(exc)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to validate image content.",
        )

    # 5. Generate Safe UUID-based filename (Never use client-supplied filename)
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    upload_dir = get_templates_upload_dir()
    save_path = os.path.abspath(os.path.join(upload_dir, safe_filename))

    # Path traversal safety check
    if not save_path.startswith(upload_dir):
        logger.error(f"Path traversal attempt detected in upload: {filename}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid upload path.",
        )

    with open(save_path, "wb") as f:
        f.write(content)

    return save_path, width, height


def delete_stored_file(file_path: Optional[str]) -> None:
    """Safely removes a stored file from disk if it exists."""
    if not file_path:
        return
    try:
        abs_path = os.path.abspath(file_path)
        upload_dir = os.path.abspath(settings.UPLOAD_DIR)
        # Ensure path is within configured storage directory
        if abs_path.startswith(upload_dir) and os.path.exists(abs_path):
            os.remove(abs_path)
            logger.info(f"Safely deleted storage file: {abs_path}")
    except Exception as exc:
        logger.warning(f"Failed to delete stored file {file_path}: {str(exc)}")
