export type CampaignStatus =
  | 'draft'
  | 'queued'
  | 'sending'
  | 'paused'
  | 'completed'
  | 'completed_with_errors'
  | 'failed'
  | 'cancelled';

export type DeliveryStatus =
  | 'pending'
  | 'sending'
  | 'sent'
  | 'failed'
  | 'skipped';

export interface EmailProviderConfig {
  id: string;
  project_id: string;
  provider_type: string;
  host: string;
  port: number;
  username: string;
  use_tls: boolean;
  from_email: string;
  from_name?: string | null;
  reply_to?: string | null;
  enabled: boolean;
  is_configured: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmailProviderConfigRequest {
  provider_type?: string;
  host: string;
  port: number;
  username: string;
  password?: string;
  use_tls: boolean;
  from_email: string;
  from_name?: string;
  reply_to?: string;
  enabled: boolean;
}

export interface EmailProviderTestRequest {
  test_recipient: string;
}

export interface EmailProviderTestResponse {
  success: boolean;
  message: string;
}

export interface EmailCampaign {
  id: string;
  project_id: string;
  dataset_id: string;
  template_id?: string | null;
  name: string;
  subject: string;
  body_html: string;
  body_text?: string | null;
  recipient_email_column: string;
  status: CampaignStatus;
  total_count: number;
  pending_count: number;
  sent_count: number;
  failed_count: number;
  skipped_count: number;
  progress: number;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateEmailCampaignRequest {
  name: string;
  dataset_id: string;
  template_id?: string | null;
  recipient_email_column: string;
  subject: string;
  body_html: string;
  body_text?: string;
}

export interface EmailPreviewRequest {
  dataset_id: string;
  template_id?: string | null;
  recipient_email_column: string;
  subject: string;
  body_html: string;
  body_text?: string;
  row_index?: number;
}

export interface EmailPreviewResponse {
  recipient_email: string;
  recipient_name?: string | null;
  subject: string;
  body_html: string;
  body_text?: string | null;
  attachment_filename?: string | null;
  sample_variables: Record<string, any>;
}

export interface EmailDelivery {
  id: string;
  campaign_id: string;
  certificate_id?: string | null;
  dataset_row_id?: string | null;
  recipient_email: string;
  recipient_name?: string | null;
  subject: string;
  status: DeliveryStatus;
  attempt_count: number;
  provider_message_id?: string | null;
  error_code?: string | null;
  error_message?: string | null;
  sent_at?: string | null;
  last_attempt_at?: string | null;
  created_at: string;
}

export interface EmailCampaignListResponse {
  campaigns: EmailCampaign[];
  total: number;
  page: number;
  page_size: number;
}

export interface EmailDeliveryListResponse {
  deliveries: EmailDelivery[];
  total: number;
  page: number;
  page_size: number;
}

export interface EmailColumnSuggestionResponse {
  suggested_column?: string | null;
  all_headers: string[];
}
