import { fetchApi } from './api';
import {
  EmailProviderConfig,
  EmailProviderConfigRequest,
  EmailProviderTestRequest,
  EmailProviderTestResponse,
  EmailCampaign,
  CreateEmailCampaignRequest,
  EmailCampaignListResponse,
  EmailDeliveryListResponse,
  EmailPreviewRequest,
  EmailPreviewResponse,
  EmailColumnSuggestionResponse,
} from '../types/emailCampaign';

// =============================================================================
// Provider Settings
// =============================================================================

export const getEmailProviderConfig = async (
  projectId: string
): Promise<EmailProviderConfig | null> => {
  try {
    return await fetchApi<EmailProviderConfig>(`/api/v1/projects/${projectId}/email-provider`, {
      method: 'GET',
    });
  } catch (err: any) {
    if (err?.message?.includes('404')) {
      return null;
    }
    throw err;
  }
};

export const saveEmailProviderConfig = async (
  projectId: string,
  payload: EmailProviderConfigRequest
): Promise<EmailProviderConfig> => {
  return fetchApi<EmailProviderConfig>(`/api/v1/projects/${projectId}/email-provider`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const testEmailProviderConnection = async (
  projectId: string,
  payload: EmailProviderTestRequest
): Promise<EmailProviderTestResponse> => {
  return fetchApi<EmailProviderTestResponse>(`/api/v1/projects/${projectId}/email-provider/test`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

// =============================================================================
// Column Suggestions & Previews
// =============================================================================

export const getEmailColumnSuggestions = async (
  projectId: string,
  datasetId: string
): Promise<EmailColumnSuggestionResponse> => {
  return fetchApi<EmailColumnSuggestionResponse>(
    `/api/v1/projects/${projectId}/datasets/${datasetId}/email-columns`,
    { method: 'GET' }
  );
};

export const previewEmailCampaign = async (
  projectId: string,
  payload: EmailPreviewRequest
): Promise<EmailPreviewResponse> => {
  return fetchApi<EmailPreviewResponse>(`/api/v1/projects/${projectId}/email-campaigns/preview`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

// =============================================================================
// Campaign Lifecycle
// =============================================================================

export const createEmailCampaign = async (
  projectId: string,
  payload: CreateEmailCampaignRequest
): Promise<EmailCampaign> => {
  return fetchApi<EmailCampaign>(`/api/v1/projects/${projectId}/email-campaigns`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const listEmailCampaigns = async (
  projectId: string,
  page: number = 1,
  pageSize: number = 20,
  status?: string,
  search?: string
): Promise<EmailCampaignListResponse> => {
  const query = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (status) query.append('status', status);
  if (search) query.append('search', search);

  return fetchApi<EmailCampaignListResponse>(
    `/api/v1/projects/${projectId}/email-campaigns?${query.toString()}`,
    { method: 'GET' }
  );
};

export const getEmailCampaign = async (
  projectId: string,
  campaignId: string
): Promise<EmailCampaign> => {
  return fetchApi<EmailCampaign>(
    `/api/v1/projects/${projectId}/email-campaigns/${campaignId}`,
    { method: 'GET' }
  );
};

export const sendEmailCampaign = async (
  projectId: string,
  campaignId: string
): Promise<EmailCampaign> => {
  return fetchApi<EmailCampaign>(
    `/api/v1/projects/${projectId}/email-campaigns/${campaignId}/send`,
    { method: 'POST' }
  );
};

export const getCampaignProgress = async (
  projectId: string,
  campaignId: string
): Promise<EmailCampaign> => {
  return fetchApi<EmailCampaign>(
    `/api/v1/projects/${projectId}/email-campaigns/${campaignId}/progress`,
    { method: 'GET' }
  );
};

export const listCampaignDeliveries = async (
  projectId: string,
  campaignId: string,
  page: number = 1,
  pageSize: number = 20,
  status?: string,
  search?: string
): Promise<EmailDeliveryListResponse> => {
  const query = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (status) query.append('status', status);
  if (search) query.append('search', search);

  return fetchApi<EmailDeliveryListResponse>(
    `/api/v1/projects/${projectId}/email-campaigns/${campaignId}/deliveries?${query.toString()}`,
    { method: 'GET' }
  );
};

export const retryFailedDeliveries = async (
  projectId: string,
  campaignId: string
): Promise<EmailCampaign> => {
  return fetchApi<EmailCampaign>(
    `/api/v1/projects/${projectId}/email-campaigns/${campaignId}/retry-failed`,
    { method: 'POST' }
  );
};

export const cancelEmailCampaign = async (
  projectId: string,
  campaignId: string
): Promise<EmailCampaign> => {
  return fetchApi<EmailCampaign>(
    `/api/v1/projects/${projectId}/email-campaigns/${campaignId}/cancel`,
    { method: 'POST' }
  );
};

export const deleteEmailCampaign = async (
  projectId: string,
  campaignId: string
): Promise<void> => {
  await fetchApi(`/api/v1/projects/${projectId}/email-campaigns/${campaignId}`, {
    method: 'DELETE',
  });
};
