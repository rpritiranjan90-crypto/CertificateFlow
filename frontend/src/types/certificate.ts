export type CertificateFormat = 'pdf' | 'png';
export type CertificateStatus = 'pending' | 'generating' | 'generated' | 'failed';
export type GenerationJobStatus = 'queued' | 'running' | 'completed' | 'completed_with_errors' | 'failed';

export interface GenerationRequest {
  template_id: string;
  dataset_id: string;
  output_format: CertificateFormat;
}

export interface GenerationJob {
  id: string;
  project_id: string;
  template_id: string;
  dataset_id: string;
  output_format: CertificateFormat;
  status: GenerationJobStatus;
  total_count: number;
  success_count: number;
  failed_count: number;
  progress: number;
  error_summary?: Record<string, any> | null;
  created_at: string;
  completed_at?: string | null;
}

export interface Certificate {
  id: string;
  project_id: string;
  template_id: string;
  dataset_id: string;
  dataset_row_id?: string | null;
  generation_job_id?: string | null;
  certificate_id: string;
  recipient_name: string;
  output_format: CertificateFormat;
  status: CertificateStatus;
  error_message?: string | null;
  verification_code?: string | null;
  verification_status?: 'valid' | 'revoked' | string;
  revoked_at?: string | null;
  revocation_reason?: string | null;
  verification_enabled?: boolean;
  created_at: string;
  updated_at: string;
}

export interface CertificateListResponse {
  certificates: Certificate[];
  total: number;
  page: number;
  page_size: number;
}
