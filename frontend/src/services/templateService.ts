import { fetchApi, getAccessToken } from './api';
import {
  Template,
  TemplateListResponse,
  TemplateCreatePayload,
  TemplateUpdatePayload,
  BackgroundUploadResponse,
} from '../types/template';

export async function listTemplates(projectId: string): Promise<TemplateListResponse> {
  return fetchApi<TemplateListResponse>(`/api/v1/projects/${projectId}/templates`, {
    method: 'GET',
  });
}

export async function createTemplate(
  projectId: string,
  payload: TemplateCreatePayload
): Promise<Template> {
  return fetchApi<Template>(`/api/v1/projects/${projectId}/templates`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getTemplate(
  projectId: string,
  templateId: string
): Promise<Template> {
  return fetchApi<Template>(`/api/v1/projects/${projectId}/templates/${templateId}`, {
    method: 'GET',
  });
}

export async function updateTemplate(
  projectId: string,
  templateId: string,
  payload: TemplateUpdatePayload
): Promise<Template> {
  return fetchApi<Template>(`/api/v1/projects/${projectId}/templates/${templateId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteTemplate(
  projectId: string,
  templateId: string
): Promise<{ success: boolean; message: string }> {
  return fetchApi<{ success: boolean; message: string }>(
    `/api/v1/projects/${projectId}/templates/${templateId}`,
    {
      method: 'DELETE',
    }
  );
}

export async function uploadBackgroundImage(
  projectId: string,
  templateId: string,
  file: File
): Promise<BackgroundUploadResponse> {
  const token = getAccessToken();
  const formData = new FormData();
  formData.append('file', file);

  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(
    `/api/v1/projects/${projectId}/templates/${templateId}/background`,
    {
      method: 'POST',
      headers,
      body: formData,
      credentials: 'include',
    }
  );

  if (!response.ok) {
    let errorMsg = 'Failed to upload background image';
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

export async function fetchBackgroundBlobUrl(
  projectId: string,
  templateId: string
): Promise<string> {
  const token = getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(
    `/api/v1/projects/${projectId}/templates/${templateId}/background`,
    {
      method: 'GET',
      headers,
      credentials: 'include',
    }
  );

  if (!response.ok) {
    throw new Error('Failed to load background image');
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
