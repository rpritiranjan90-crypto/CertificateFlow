export type DatasetStatus = 'uploaded' | 'mapped' | 'validated' | 'error';

export interface DatasetValidationError {
  row: number;
  column: string;
  code: 'REQUIRED' | 'DUPLICATE' | 'INVALID_DATE' | 'EMPTY_ROW' | 'EXCESSIVE_LENGTH' | 'MISSING_MAPPING' | string;
  message: string;
}

export interface ValidationSummary {
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  errors_by_column?: Record<string, number>;
  errors?: DatasetValidationError[];
}

export interface Dataset {
  id: string;
  project_id: string;
  template_id?: string | null;
  name: string;
  original_filename: string;
  file_type: 'csv' | 'xlsx' | string;
  row_count: number;
  column_count: number;
  headers: string[];
  status: DatasetStatus;
  validation_summary?: ValidationSummary | null;
  column_mapping?: Record<string, string> | null;
  created_at: string;
  updated_at: string;
}

export interface DatasetListResponse {
  datasets: Dataset[];
  total: number;
}

export interface DatasetPreviewRow {
  row_number: number;
  row_data: Record<string, any>;
  validation_status: 'valid' | 'invalid' | 'pending';
  validation_errors?: DatasetValidationError[];
}

export interface DatasetPreviewResponse {
  dataset_id: string;
  headers: string[];
  rows: DatasetPreviewRow[];
  total_rows: number;
  column_count: number;
  limit: number;
  offset: number;
}

export interface ColumnMappingPayload {
  template_id?: string | null;
  column_mapping: Record<string, string>;
}

export interface DatasetValidationResponse {
  dataset_id: string;
  status: DatasetStatus;
  validation_summary: ValidationSummary;
}
