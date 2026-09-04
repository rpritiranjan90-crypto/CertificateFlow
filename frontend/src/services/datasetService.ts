import { fetchApi, getAccessToken } from './api';
import {
  Dataset,
  DatasetListResponse,
  DatasetPreviewResponse,
  ColumnMappingPayload,
  DatasetValidationResponse,
} from '../types/dataset';

export async function listDatasets(projectId: string): Promise<DatasetListResponse> {
  return fetchApi<DatasetListResponse>(`/api/v1/projects/${projectId}/datasets`, {
    method: 'GET',
  });
}

export async function getDataset(projectId: string, datasetId: string): Promise<Dataset> {
  return fetchApi<Dataset>(`/api/v1/projects/${projectId}/datasets/${datasetId}`, {
    method: 'GET',
  });
}

export async function uploadDataset(
  projectId: string,
  file: File,
  name?: string,
  templateId?: string
): Promise<Dataset> {
  const token = getAccessToken();
  const formData = new FormData();
  formData.append('file', file);
  if (name && name.trim()) {
    formData.append('name', name.trim());
  }
  if (templateId) {
    formData.append('template_id', templateId);
  }

  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`/api/v1/projects/${projectId}/datasets`, {
    method: 'POST',
    headers,
    body: formData,
    credentials: 'include',
  });

  if (!response.ok) {
    let errorMsg = 'Failed to upload spreadsheet dataset.';
    try {
      const errJson = await response.json();
      errorMsg = errJson.detail || errorMsg;
    } catch {
      errorMsg = response.statusText || errorMsg;
    }
    throw new Error(errorMsg);
  }

  return response.json();
}

export async function previewDataset(
  projectId: string,
  datasetId: string,
  limit = 20,
  offset = 0
): Promise<DatasetPreviewResponse> {
  return fetchApi<DatasetPreviewResponse>(
    `/api/v1/projects/${projectId}/datasets/${datasetId}/preview?limit=${limit}&offset=${offset}`,
    {
      method: 'POST',
    }
  );
}

export async function updateColumnMapping(
  projectId: string,
  datasetId: string,
  payload: ColumnMappingPayload
): Promise<Dataset> {
  return fetchApi<Dataset>(`/api/v1/projects/${projectId}/datasets/${datasetId}/mapping`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function validateDataset(
  projectId: string,
  datasetId: string
): Promise<DatasetValidationResponse> {
  return fetchApi<DatasetValidationResponse>(
    `/api/v1/projects/${projectId}/datasets/${datasetId}/validate`,
    {
      method: 'POST',
    }
  );
}

export async function deleteDataset(
  projectId: string,
  datasetId: string
): Promise<{ success: boolean; message: string }> {
  return fetchApi<{ success: boolean; message: string }>(
    `/api/v1/projects/${projectId}/datasets/${datasetId}`,
    {
      method: 'DELETE',
    }
  );
}
