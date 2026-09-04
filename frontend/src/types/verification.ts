export interface PublicCertificateData {
  certificate_id: string;
  recipient_name: string;
  course_name?: string | null;
  organization_name?: string | null;
  issue_date?: string | null;
}

export interface PublicVerificationResponse {
  valid: boolean;
  status: 'valid' | 'revoked' | 'not_found' | 'invalid';
  certificate?: PublicCertificateData | null;
  message?: string | null;
  verified_at?: string | null;
  revoked_at?: string | null;
  revocation_reason?: string | null;
}

export interface PublicVerificationStatusResponse {
  valid: boolean;
  status: string;
  certificate_id?: string | null;
}

export interface RevokeCertificateRequest {
  reason?: string;
}

export interface VerificationLog {
  id: string;
  certificate_id?: string | null;
  project_id?: string | null;
  verification_code_entered?: string | null;
  verification_result: 'valid' | 'revoked' | 'not_found' | 'invalid' | string;
  verification_method: 'qr' | 'code' | 'api' | string;
  user_agent?: string | null;
  verified_at: string;
  created_at: string;
}

export interface VerificationHistoryResponse {
  items: VerificationLog[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
