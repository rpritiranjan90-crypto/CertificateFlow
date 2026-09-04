import { fetchApi } from './api';
import { Project, ProjectListResponse } from '../types/project';

export async function listProjects(): Promise<ProjectListResponse> {
  return fetchApi<ProjectListResponse>('/api/v1/projects', {
    method: 'GET',
  });
}

export async function getProject(projectId: string): Promise<Project> {
  return fetchApi<Project>(`/api/v1/projects/${projectId}`, {
    method: 'GET',
  });
}

export async function createProject(payload: {
  name: string;
  description?: string;
}): Promise<Project> {
  return fetchApi<Project>('/api/v1/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProject(
  projectId: string,
  payload: { name?: string; description?: string; status?: string }
): Promise<Project> {
  return fetchApi<Project>(`/api/v1/projects/${projectId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(
  projectId: string
): Promise<{ success: boolean; message: string }> {
  return fetchApi<{ success: boolean; message: string }>(
    `/api/v1/projects/${projectId}`,
    {
      method: 'DELETE',
    }
  );
}
