/**
 * Analytics and Reporting API Client Service.
 */
import { fetchApi, getAccessToken } from './api';
import {
  DashboardSummary,
  ActivityListResponse,
  TimeSeriesResponse,
  ProjectAnalyticsResponse,
  CertificateAnalytics,
  EmailAnalytics,
  VerificationAnalytics,
} from '@/types/analytics';

export const analyticsService = {
  /**
   * Fetch authenticated user's global dashboard KPI summary.
   */
  async getDashboardSummary(): Promise<DashboardSummary> {
    return fetchApi<DashboardSummary>('/api/v1/dashboard/summary');
  },

  /**
   * Fetch global activity audit log feed.
   */
  async getDashboardActivity(page = 1, pageSize = 20): Promise<ActivityListResponse> {
    return fetchApi<ActivityListResponse>(
      `/api/v1/dashboard/activity?page=${page}&page_size=${pageSize}`
    );
  },

  /**
   * Fetch certificate generation time series trend.
   */
  async getCertificateTrend(
    startDate?: string,
    endDate?: string,
    interval = 'daily'
  ): Promise<TimeSeriesResponse> {
    const params = new URLSearchParams({ interval });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    return fetchApi<TimeSeriesResponse>(`/api/v1/dashboard/certificates/trend?${params.toString()}`);
  },

  /**
   * Fetch email delivery time series trend.
   */
  async getEmailTrend(
    startDate?: string,
    endDate?: string,
    interval = 'daily'
  ): Promise<TimeSeriesResponse> {
    const params = new URLSearchParams({ interval });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    return fetchApi<TimeSeriesResponse>(`/api/v1/dashboard/emails/trend?${params.toString()}`);
  },

  /**
   * Fetch verification attempts time series trend.
   */
  async getVerificationTrend(
    startDate?: string,
    endDate?: string,
    interval = 'daily'
  ): Promise<TimeSeriesResponse> {
    const params = new URLSearchParams({ interval });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    return fetchApi<TimeSeriesResponse>(`/api/v1/dashboard/verifications/trend?${params.toString()}`);
  },

  /**
   * Fetch comprehensive project-scoped analytics.
   */
  async getProjectAnalytics(projectId: string): Promise<ProjectAnalyticsResponse> {
    return fetchApi<ProjectAnalyticsResponse>(`/api/v1/projects/${projectId}/analytics`);
  },

  /**
   * Fetch certificate statistics for a project.
   */
  async getProjectCertificateAnalytics(projectId: string): Promise<CertificateAnalytics> {
    return fetchApi<CertificateAnalytics>(`/api/v1/projects/${projectId}/analytics/certificates`);
  },

  /**
   * Fetch email delivery statistics for a project.
   */
  async getProjectEmailAnalytics(projectId: string): Promise<EmailAnalytics> {
    return fetchApi<EmailAnalytics>(`/api/v1/projects/${projectId}/analytics/emails`);
  },

  /**
   * Fetch verification statistics for a project.
   */
  async getProjectVerificationAnalytics(projectId: string): Promise<VerificationAnalytics> {
    return fetchApi<VerificationAnalytics>(`/api/v1/projects/${projectId}/analytics/verifications`);
  },

  /**
   * Fetch project-scoped activity logs.
   */
  async getProjectActivity(
    projectId: string,
    page = 1,
    pageSize = 20
  ): Promise<ActivityListResponse> {
    return fetchApi<ActivityListResponse>(
      `/api/v1/projects/${projectId}/analytics/activity?page=${page}&page_size=${pageSize}`
    );
  },

  /**
   * Download CSV report for project certificates.
   */
  async downloadCertificateReport(
    projectId: string,
    startDate?: string,
    endDate?: string
  ): Promise<void> {
    const params = new URLSearchParams({ format: 'csv' });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);

    await this._downloadReportBlob(
      `/api/v1/projects/${projectId}/reports/certificates?${params.toString()}`,
      `certificates_report_${projectId}.csv`
    );
  },

  /**
   * Download CSV report for project email deliveries.
   */
  async downloadEmailReport(
    projectId: string,
    startDate?: string,
    endDate?: string
  ): Promise<void> {
    const params = new URLSearchParams({ format: 'csv' });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);

    await this._downloadReportBlob(
      `/api/v1/projects/${projectId}/reports/email-deliveries?${params.toString()}`,
      `email_deliveries_report_${projectId}.csv`
    );
  },

  /**
   * Download CSV report for project verification attempts.
   */
  async downloadVerificationReport(
    projectId: string,
    startDate?: string,
    endDate?: string
  ): Promise<void> {
    const params = new URLSearchParams({ format: 'csv' });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);

    await this._downloadReportBlob(
      `/api/v1/projects/${projectId}/reports/verifications?${params.toString()}`,
      `verifications_report_${projectId}.csv`
    );
  },

  /**
   * Helper to fetch authenticated report binary/text and trigger browser download.
   */
  async _downloadReportBlob(url: string, defaultFilename: string): Promise<void> {
    const headers: Record<string, string> = {};
    const token = getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      let err = 'Failed to download report.';
      try {
        const errJson = await response.json();
        err = errJson.detail || err;
      } catch {
        err = response.statusText || err;
      }
      throw new Error(err);
    }

    const contentDisposition = response.headers.get('Content-Disposition');
    let filename = defaultFilename;
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?([^";]+)"?/i);
      if (match && match[1]) {
        filename = match[1];
      }
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(downloadUrl);
    document.body.removeChild(a);
  },
};
