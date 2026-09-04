"""Secure Spreadsheet Ingestion, Parsing, Mapping & Validation Service."""
import io
import os
import re
import csv
import uuid
from typing import Tuple, List, Dict, Any, Optional
from datetime import datetime
from fastapi import UploadFile, HTTPException, status
import pandas as pd
from dateutil import parser as date_parser

from app.core.config import settings
from app.core.logging import logger

ALLOWED_EXTENSIONS = {".csv", ".xlsx"}
ALLOWED_MIME_TYPES = {
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/octet-stream",
    "text/plain",
}
MAX_FILE_SIZE_BYTES = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024  # 10 MB
MAX_DATASET_ROWS = 5000  # Max allowed rows for safety
MAX_STRING_LENGTH = 500

CERTIFICATE_FIELDS = [
    "recipient_name",
    "course_name",
    "date",
    "certificate_id",
    "organization_name",
    "custom_text",
]

REQUIRED_CERTIFICATE_FIELDS = {"recipient_name", "certificate_id"}

AUTO_SUGGEST_KEYWORDS: Dict[str, List[str]] = {
    "recipient_name": ["name", "fullname", "studentname", "recipient", "recipientname", "participant", "candidate", "attendee", "student"],
    "course_name": ["course", "coursename", "workshop", "event", "eventname", "program", "topic", "subject", "certification", "track"],
    "date": ["date", "issuedate", "completiondate", "awardedon", "eventdate", "timestamp", "issue"],
    "certificate_id": ["certificateid", "certid", "certno", "certificateno", "certificatenumber", "rollno", "serial", "serialno", "id", "registrationno", "regno"],
    "organization_name": ["organization", "organizationname", "company", "institute", "university", "college", "issuer", "school", "academy"],
    "custom_text": ["description", "remarks", "score", "grade", "custom", "customtext", "notes", "achievement"],
}


def get_datasets_upload_dir() -> str:
    """Returns absolute path to the datasets upload directory, ensuring it exists."""
    target_dir = os.path.abspath(os.path.join(settings.UPLOAD_DIR, "datasets"))
    os.makedirs(target_dir, exist_ok=True)
    return target_dir


def delete_stored_dataset_file(file_path: Optional[str]) -> None:
    """Safely removes a stored dataset file from disk if it exists."""
    if not file_path:
        return
    try:
        abs_path = os.path.abspath(file_path)
        upload_dir = os.path.abspath(settings.UPLOAD_DIR)
        if abs_path.startswith(upload_dir) and os.path.exists(abs_path):
            os.remove(abs_path)
            logger.info(f"Safely deleted dataset file: {abs_path}")
    except Exception as exc:
        logger.warning(f"Failed to delete stored dataset file {file_path}: {str(exc)}")


def normalize_header(header: str) -> str:
    """Normalizes a column header string for matching (lowercase, alphanumeric only)."""
    return re.sub(r"[^a-z0-9]", "", str(header).lower())


def auto_suggest_mapping(headers: List[str]) -> Dict[str, str]:
    """Suggests an initial mapping from spreadsheet columns to CertificateFlow fields."""
    mapping: Dict[str, str] = {}
    assigned_targets = set()

    for col in headers:
        norm = normalize_header(col)
        for target_field, keywords in AUTO_SUGGEST_KEYWORDS.items():
            if target_field in assigned_targets:
                continue
            if norm == target_field or norm in keywords or any(kw in norm for kw in keywords):
                mapping[col] = target_field
                assigned_targets.add(target_field)
                break

    return mapping


def _clean_cell_value(val: Any) -> Any:
    """Cleans up raw cell values, converting NaN/nulls to empty string or clean string."""
    if pd.isna(val) or val is None:
        return ""
    if isinstance(val, (datetime, pd.Timestamp)):
        return val.strftime("%Y-%m-%d")
    val_str = str(val).strip()
    if val_str.lower() in {"nan", "nat", "none", "null"}:
        return ""
    return val_str


async def validate_and_save_spreadsheet(
    file: UploadFile,
) -> Tuple[str, str, List[str], List[Dict[str, Any]], int, int]:
    """Validates uploaded spreadsheet, saves to disk securely, and extracts data.

    Returns:
        Tuple[save_path, file_type, headers, rows_data, row_count, column_count]
    """
    # 1. Filename & Extension Check
    filename = file.filename or ""
    _, ext = os.path.splitext(filename.lower())
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported spreadsheet format '{ext}'. Allowed formats: .csv, .xlsx",
        )

    file_type = "csv" if ext == ".csv" else "xlsx"

    # 2. Content & Size Check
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

    # 3. Parse Data via Pandas
    try:
        buffer = io.BytesIO(content)
        if file_type == "csv":
            # Detect encoding and delimiter
            try:
                # Try UTF-8 first
                df = pd.read_csv(buffer, encoding="utf-8-sig", sep=None, engine="python")
            except Exception:
                buffer.seek(0)
                try:
                    df = pd.read_csv(buffer, encoding="latin-1", sep=None, engine="python")
                except Exception as csv_err:
                    logger.warning(f"CSV parse error: {str(csv_err)}")
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="The uploaded CSV file is corrupted, malformed, or has an unsupported encoding.",
                    )
        else:
            # Excel XLSX
            try:
                df = pd.read_excel(buffer, engine="openpyxl", sheet_name=0)
            except Exception as xlsx_err:
                logger.warning(f"XLSX parse error: {str(xlsx_err)}")
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="The uploaded Excel file is corrupted, encrypted, or not a valid XLSX workbook.",
                )

    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Unexpected error parsing spreadsheet: {str(exc)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to parse spreadsheet content.",
        )

    # Validate structure
    if df.empty or len(df.columns) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Spreadsheet contains no data rows or columns.",
        )

    if len(df) > MAX_DATASET_ROWS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Spreadsheet row count ({len(df)}) exceeds the maximum allowed limit of {MAX_DATASET_ROWS} rows.",
        )

    # Clean headers (preserve non-empty strings)
    headers = [str(col).strip() for col in df.columns if str(col).strip()]
    if not headers:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Spreadsheet does not contain any valid column headers.",
        )

    # Clean rows data
    rows_data: List[Dict[str, Any]] = []
    for idx, row in df.iterrows():
        row_dict = {}
        for col in headers:
            row_dict[col] = _clean_cell_value(row.get(col, ""))
        rows_data.append(row_dict)

    row_count = len(rows_data)
    column_count = len(headers)

    # 4. Save to secure UUID path
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    upload_dir = get_datasets_upload_dir()
    save_path = os.path.abspath(os.path.join(upload_dir, safe_filename))

    if not save_path.startswith(upload_dir):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid upload path.",
        )

    with open(save_path, "wb") as f:
        f.write(content)

    return save_path, file_type, headers, rows_data, row_count, column_count


def validate_dataset_records(
    rows: List[Dict[str, Any]],
    column_mapping: Dict[str, str],
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """Runs the validation engine over dataset rows against mapped fields.

    Returns:
        Tuple[row_validations, validation_summary]
    """
    total_rows = len(rows)
    valid_rows = 0
    error_rows = 0
    errors_by_column: Dict[str, int] = {}
    all_errors: List[Dict[str, Any]] = []
    row_validations: List[Dict[str, Any]] = []

    # Map reverse: target_field -> spreadsheet_col
    target_to_col: Dict[str, str] = {}
    for col, target in column_mapping.items():
        if target:
            target_to_col[target] = col

    # Check required mappings
    missing_required_mappings = [
        rf for rf in REQUIRED_CERTIFICATE_FIELDS if rf not in target_to_col
    ]
    if missing_required_mappings:
        global_err_msg = f"Missing required column mappings for: {', '.join(missing_required_mappings)}."
        all_errors.append({
            "row": 0,
            "column": "mapping",
            "code": "MISSING_MAPPING",
            "message": global_err_msg,
        })

    # Track duplicate certificate IDs
    cert_id_seen: Dict[str, int] = {}  # cert_id_value -> first_row_number
    cert_col = target_to_col.get("certificate_id")

    if cert_col:
        for r_idx, row in enumerate(rows, start=1):
            val = str(row.get(cert_col, "")).strip()
            if val:
                if val in cert_id_seen:
                    # Duplicate found
                    pass
                else:
                    cert_id_seen[val] = r_idx

    # Process each row
    for r_idx, row in enumerate(rows, start=1):
        row_errors: List[Dict[str, Any]] = []

        # Check if entire row is empty
        if all(not str(v).strip() for v in row.values()):
            err = {
                "row": r_idx,
                "column": "all",
                "code": "EMPTY_ROW",
                "message": "Row is empty.",
            }
            row_errors.append(err)
            all_errors.append(err)
            errors_by_column["all"] = errors_by_column.get("all", 0) + 1
        else:
            # Check required fields
            for req_field in REQUIRED_CERTIFICATE_FIELDS:
                col_name = target_to_col.get(req_field)
                if col_name:
                    cell_val = str(row.get(col_name, "")).strip()
                    if not cell_val:
                        field_label = req_field.replace("_", " ").capitalize()
                        err = {
                            "row": r_idx,
                            "column": col_name,
                            "code": "REQUIRED",
                            "message": f"{field_label} is required.",
                        }
                        row_errors.append(err)
                        all_errors.append(err)
                        errors_by_column[col_name] = errors_by_column.get(col_name, 0) + 1

            # Check duplicate certificate IDs
            if cert_col:
                cert_val = str(row.get(cert_col, "")).strip()
                if cert_val and cert_id_seen.get(cert_val, r_idx) != r_idx:
                    err = {
                        "row": r_idx,
                        "column": cert_col,
                        "code": "DUPLICATE",
                        "message": f"Duplicate certificate ID '{cert_val}' (first seen on row {cert_id_seen[cert_val]}).",
                    }
                    row_errors.append(err)
                    all_errors.append(err)
                    errors_by_column[cert_col] = errors_by_column.get(cert_col, 0) + 1

            # Check date field format if mapped
            date_col = target_to_col.get("date")
            if date_col:
                date_val = str(row.get(date_col, "")).strip()
                if date_val:
                    try:
                        date_parser.parse(date_val)
                    except Exception:
                        err = {
                            "row": r_idx,
                            "column": date_col,
                            "code": "INVALID_DATE",
                            "message": f"Invalid date value '{date_val}'.",
                        }
                        row_errors.append(err)
                        all_errors.append(err)
                        errors_by_column[date_col] = errors_by_column.get(date_col, 0) + 1

            # Check excessive string length on mapped values
            for col_name in column_mapping.keys():
                cell_val = str(row.get(col_name, "")).strip()
                if len(cell_val) > MAX_STRING_LENGTH:
                    err = {
                        "row": r_idx,
                        "column": col_name,
                        "code": "EXCESSIVE_LENGTH",
                        "message": f"Value in '{col_name}' exceeds maximum allowed length of {MAX_STRING_LENGTH} characters.",
                    }
                    row_errors.append(err)
                    all_errors.append(err)
                    errors_by_column[col_name] = errors_by_column.get(col_name, 0) + 1

        is_valid = len(row_errors) == 0 and not missing_required_mappings
        if is_valid:
            valid_rows += 1
        else:
            error_rows += 1

        row_validations.append({
            "row_number": r_idx,
            "validation_status": "valid" if len(row_errors) == 0 else "invalid",
            "validation_errors": row_errors,
        })

    validation_summary = {
        "total_rows": total_rows,
        "valid_rows": valid_rows,
        "error_rows": error_rows,
        "errors_by_column": errors_by_column,
        "errors": all_errors,
    }

    return row_validations, validation_summary
