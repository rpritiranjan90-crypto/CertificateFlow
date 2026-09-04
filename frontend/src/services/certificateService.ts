import { fetchApi, getAccessToken } from './api';
import {
  GenerationRequest,
  GenerationJob,
  Certificate,
  CertificateListResponse,
} from '../types/certificate';

export const generateCertificates = async (
  projectId: string,
  payload: GenerationRequest
): Promise<GenerationJob> => {
  return fetchApi<GenerationJob>(`/api/v1/projects/${projectId}/certificates/generate`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const getGenerationJob = async (
  projectId: string,
  jobId: string
): Promise<GenerationJob> => {
  return fetchApi<GenerationJob>(`/api/v1/projects/${projectId}/generation-jobs/${jobId}`, {
    method: 'GET',
  });
};

export const listCertificates = async (
  projectId: string,
  page: number = 1,
  pageSize: number = 20,
  status?: string,
  search?: string
): Promise<CertificateListResponse> => {
  const query = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (status) query.append('status', status);
  if (search) query.append('search', search);

  return fetchApi<CertificateListResponse>(
    `/api/v1/projects/${projectId}/certificates?${query.toString()}`,
    { method: 'GET' }
  );
};

export const getCertificate = async (
  projectId: string,
  certificateId: string
): Promise<Certificate> => {
  return fetchApi<Certificate>(
    `/api/v1/projects/${projectId}/certificates/${certificateId}`,
    { method: 'GET' }
  );
};

export const fetchCertificateBlobUrl = async (
  projectId: string,
  certificateId: string
): Promise<string> => {
  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(
    `/api/v1/projects/${projectId}/certificates/${certificateId}/download`,
    {
      method: 'GET',
      headers,
      credentials: 'include',
    }
  );

  if (!response.ok) {
    throw new Error('Failed to fetch certificate file');
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

export const downloadCertificateFile = async (
  projectId: string,
  certificateId: string,
  filename: string
): Promise<void> => {
  const blobUrl = await fetchCertificateBlobUrl(projectId, certificateId);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
};

export const downloadJobZipArchive = async (
  projectId: string,
  jobId: string,
  archiveFilename?: string
): Promise<void> => {
  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(
    `/api/v1/projects/${projectId}/generation-jobs/${jobId}/download`,
    {
      method: 'GET',
      headers,
      credentials: 'include',
    }
  );

  if (!response.ok) {
    throw new Error('Failed to download batch ZIP archive');
  }

  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = archiveFilename || `certificates_job_${jobId.slice(0, 8)}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
};

export const regenerateCertificate = async (
  projectId: string,
  certificateId: string
): Promise<Certificate> => {
  return fetchApi<Certificate>(
    `/api/v1/projects/${projectId}/certificates/${certificateId}/regenerate`,
    { method: 'POST' }
  );
};

export const deleteCertificate = async (
  projectId: string,
  certificateId: string
): Promise<void> => {
  await fetchApi(`/api/v1/projects/${projectId}/certificates/${certificateId}`, {
    method: 'DELETE',
  });
};

