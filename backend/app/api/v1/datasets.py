"""Dataset Management, Ingestion, Mapping & Validation API Router."""
import os
import uuid
from typing import Optional, List, Dict, Any
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Form,
    Query,
    status,
)
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.template import Template
from app.models.dataset import Dataset
from app.models.dataset_row import DatasetRow
from app.services.spreadsheet import (
    validate_and_save_spreadsheet,
    delete_stored_dataset_file,
    auto_suggest_mapping,
    validate_dataset_records,
)
from app.schemas.dataset import (
    DatasetResponse,
    DatasetListResponse,
    DatasetPreviewResponse,
    DatasetPreviewRow,
    ColumnMappingUpdate,
    DatasetValidationResponse,
    ValidationSummary,
)

router = APIRouter(tags=["Datasets"])


async def _verify_project_ownership(
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    db: AsyncSession,
) -> Project:
    """Verifies the project exists and is owned by the current user."""
    query = select(Project).where(
        Project.id == project_id,
        Project.user_id == user_id,
    )
    result = await db.execute(query)
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    return project


async def _get_dataset_with_ownership(
    dataset_id: uuid.UUID,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    db: AsyncSession,
) -> Dataset:
    """Verifies project ownership and retrieves dataset."""
    await _verify_project_ownership(project_id, user_id, db)

    query = (
        select(Dataset)
        .where(
            Dataset.id == dataset_id,
            Dataset.project_id == project_id,
        )
    )
    result = await db.execute(query)
    dataset = result.scalar_one_or_none()
    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found.",
        )
    return dataset


@router.post(
    "/projects/{project_id}/datasets",
    response_model=DatasetResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload and ingest a recipient spreadsheet (CSV or XLSX)",
)
async def upload_dataset(
    project_id: uuid.UUID,
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    template_id: Optional[uuid.UUID] = Form(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DatasetResponse:
    await _verify_project_ownership(project_id, current_user.id, db)

    # If template_id supplied, verify ownership
    if template_id:
        tmpl_query = select(Template).where(
            Template.id == template_id,
            Template.project_id == project_id,
        )
        tmpl_res = await db.execute(tmpl_query)
        if not tmpl_res.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected template not found in this project.",
            )

    # 1. Parse and store spreadsheet
    saved_path, file_type, headers, rows_data, row_count, column_count = (
        await validate_and_save_spreadsheet(file)
    )

    # 2. Derive dataset display name
    dataset_name = (
        name.strip()
        if name and name.strip()
        else os.path.splitext(file.filename or "dataset")[0]
    )

    # 3. Compute initial auto-suggested column mapping
    suggested_mapping = auto_suggest_mapping(headers)

    # 4. Create Dataset entity
    dataset = Dataset(
        project_id=project_id,
        template_id=template_id,
        name=dataset_name,
        original_filename=file.filename or "spreadsheet.csv",
        file_type=file_type,
        file_path=saved_path,
        row_count=row_count,
        column_count=column_count,
        headers=headers,
        status="uploaded",
        column_mapping=suggested_mapping,
        validation_summary={},
    )
    db.add(dataset)
    await db.flush()

    # 5. Insert rows into database
    row_objects = [
        DatasetRow(
            dataset_id=dataset.id,
            row_number=idx + 1,
            row_data=row_dict,
            validation_status="pending",
            validation_errors=[],
        )
        for idx, row_dict in enumerate(rows_data)
    ]
    db.add_all(row_objects)
    await db.commit()

    query = (
        select(Dataset)
        .where(Dataset.id == dataset.id)
        .execution_options(populate_existing=True)
    )
    result = await db.execute(query)
    created_dataset = result.scalar_one()
    return DatasetResponse.from_orm_model(created_dataset)


@router.get(
    "/projects/{project_id}/datasets",
    response_model=DatasetListResponse,
    status_code=status.HTTP_200_OK,
    summary="List all recipient datasets in a project",
)
async def list_datasets(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DatasetListResponse:
    await _verify_project_ownership(project_id, current_user.id, db)

    query = (
        select(Dataset)
        .where(Dataset.project_id == project_id)
        .order_by(Dataset.updated_at.desc())
    )
    result = await db.execute(query)
    datasets = result.scalars().all()

    return DatasetListResponse(
        datasets=[DatasetResponse.from_orm_model(d) for d in datasets],
        total=len(datasets),
    )


@router.get(
    "/projects/{project_id}/datasets/{dataset_id}",
    response_model=DatasetResponse,
    status_code=status.HTTP_200_OK,
    summary="Get dataset details, mapping, and validation summary",
)
async def get_dataset(
    project_id: uuid.UUID,
    dataset_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DatasetResponse:
    dataset = await _get_dataset_with_ownership(
        dataset_id, project_id, current_user.id, db
    )
    return DatasetResponse.from_orm_model(dataset)


@router.delete(
    "/projects/{project_id}/datasets/{dataset_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a dataset and clean up stored spreadsheet file",
)
async def delete_dataset(
    project_id: uuid.UUID,
    dataset_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    dataset = await _get_dataset_with_ownership(
        dataset_id, project_id, current_user.id, db
    )

    file_path = dataset.file_path
    await db.delete(dataset)
    await db.commit()

    # Safely clean up physical file from disk
    if file_path:
        delete_stored_dataset_file(file_path)

    return {"success": True, "message": "Dataset deleted successfully."}


@router.post(
    "/projects/{project_id}/datasets/{dataset_id}/preview",
    response_model=DatasetPreviewResponse,
    status_code=status.HTTP_200_OK,
    summary="Fetch paginated spreadsheet rows for preview",
)
async def preview_dataset(
    project_id: uuid.UUID,
    dataset_id: uuid.UUID,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DatasetPreviewResponse:
    dataset = await _get_dataset_with_ownership(
        dataset_id, project_id, current_user.id, db
    )

    query = (
        select(DatasetRow)
        .where(DatasetRow.dataset_id == dataset_id)
        .order_by(DatasetRow.row_number.asc())
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(query)
    rows = result.scalars().all()

    return DatasetPreviewResponse(
        dataset_id=dataset.id,
        headers=dataset.headers or [],
        rows=[
            DatasetPreviewRow(
                row_number=r.row_number,
                row_data=r.row_data,
                validation_status=r.validation_status,
                validation_errors=r.validation_errors,
            )
            for r in rows
        ],
        total_rows=dataset.row_count,
        column_count=dataset.column_count,
        limit=limit,
        offset=offset,
    )


@router.patch(
    "/projects/{project_id}/datasets/{dataset_id}/mapping",
    response_model=DatasetResponse,
    status_code=status.HTTP_200_OK,
    summary="Update column mapping and associate certificate template",
)
async def update_column_mapping(
    project_id: uuid.UUID,
    dataset_id: uuid.UUID,
    payload: ColumnMappingUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DatasetResponse:
    dataset = await _get_dataset_with_ownership(
        dataset_id, project_id, current_user.id, db
    )

    # If template_id provided, verify ownership
    if payload.template_id:
        tmpl_query = select(Template).where(
            Template.id == payload.template_id,
            Template.project_id == project_id,
        )
        tmpl_res = await db.execute(tmpl_query)
        if not tmpl_res.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Template not found in this project.",
            )
        dataset.template_id = payload.template_id

    dataset.column_mapping = payload.column_mapping
    if dataset.status == "uploaded":
        dataset.status = "mapped"

    await db.commit()

    query = (
        select(Dataset)
        .where(Dataset.id == dataset_id)
        .execution_options(populate_existing=True)
    )
    result = await db.execute(query)
    updated_dataset = result.scalar_one()
    return DatasetResponse.from_orm_model(updated_dataset)


@router.post(
    "/projects/{project_id}/datasets/{dataset_id}/validate",
    response_model=DatasetValidationResponse,
    status_code=status.HTTP_200_OK,
    summary="Execute validation engine on dataset rows",
)
async def validate_dataset(
    project_id: uuid.UUID,
    dataset_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DatasetValidationResponse:
    dataset = await _get_dataset_with_ownership(
        dataset_id, project_id, current_user.id, db
    )

    # Fetch all rows for validation
    query = (
        select(DatasetRow)
        .where(DatasetRow.dataset_id == dataset_id)
        .order_by(DatasetRow.row_number.asc())
    )
    result = await db.execute(query)
    rows = result.scalars().all()

    raw_rows_data = [r.row_data for r in rows]
    row_validations, validation_summary = validate_dataset_records(
        raw_rows_data,
        dataset.column_mapping or {},
    )

    # Update row entities
    for r_entity, r_val in zip(rows, row_validations):
        r_entity.validation_status = r_val["validation_status"]
        r_entity.validation_errors = r_val["validation_errors"]

    dataset.validation_summary = validation_summary
    dataset.status = "validated" if validation_summary["error_rows"] == 0 else "error"

    await db.commit()

    return DatasetValidationResponse(
        dataset_id=dataset.id,
        status=dataset.status,
        validation_summary=ValidationSummary(**validation_summary),
    )
