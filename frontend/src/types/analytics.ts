/**
 * Phase 8 Analytics, Dashboard & Reporting Type Definitions.
 */

export interface DashboardSummary {
  projects: number;
  templates: number;
  datasets: number;
  certificates: number;
  valid_certificates: number;
  revoked_certificates: number;
  email_campaigns: number;
  emails_sent: number;
  emails_failed: number;
  email_delivery_rate: number;
  verification_attempts: number;
  successful_verifications: number;
  revoked_verifications: number;
}

export interface CertificateAnalytics {
  total: number;
  valid: number;
  revoked: number;
  generated_today: number;
  generated_this_week: number;
  generated_this_month: number;
}

export interface EmailAnalytics {
  campaigns: number;
  total_recipients: number;
  sent: number;
  failed: number;
  pending: number;
  skipped: number;
  delivery_rate: number;
}

export interface VerificationAnalytics {
  total_attempts: number;
  valid: number;
  revoked: number;
  invalid: number;
  not_found: number;
}

export interface DatasetAnalytics {
  total: number;
  validated: number;
  invalid: number;
  pending: number;
}

export interface TimeSeriesPoint {
  date: string;
  count: number;
}

export interface TimeSeriesResponse {
  metric: string;
  interval: string;
  points: TimeSeriesPoint[];
  total: number;
}

export interface RecentActivity {
  id: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  description: string;
  created_at: string;
}

export interface ActivityListResponse {
  items: RecentActivity[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ProjectAnalyticsResponse {
  project_id: string;
  project_name: string;
  summary: DashboardSummary;
  certificates: CertificateAnalytics;
  emails: EmailAnalytics;
  verifications: VerificationAnalytics;
  datasets: DatasetAnalytics;
  recent_activity: RecentActivity[];
}

export type ReportType = 'certificates' | 'email-deliveries' | 'verifications';
export type DateRangePreset = 'all' | '7d' | '30d' | 'custom';
