import { apiClient } from './client';
import { Project, ProjectDetail, ProjectMember, PaginatedResponse, ProjectStatus, ProjectMemberRole } from '../types';

export const projectsApi = {
  list: async (params?: {
    search?: string;
    status?: ProjectStatus;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Project>> => {
    const response = await apiClient.get<PaginatedResponse<Project>>('/projects/', { params });
    return response.data;
  },

  getById: async (id: number): Promise<ProjectDetail> => {
    const response = await apiClient.get<ProjectDetail>(`/projects/${id}`);
    return response.data;
  },

  create: async (data: { title: string; description?: string; status?: ProjectStatus }): Promise<Project> => {
    const response = await apiClient.post<Project>('/projects/', data);
    return response.data;
  },

  update: async (
    id: number,
    data: { title?: string; description?: string; status?: ProjectStatus }
  ): Promise<Project> => {
    const response = await apiClient.put<Project>(`/projects/${id}`, data);
    return response.data;
  },

  archive: async (id: number): Promise<Project> => {
    const response = await apiClient.post<Project>(`/projects/${id}/archive`);
    return response.data;
  },

  addMember: async (
    projectId: number,
    data: { user_id: number; role_in_project: ProjectMemberRole }
  ): Promise<ProjectMember> => {
    const response = await apiClient.post<ProjectMember>(`/projects/${projectId}/members`, data);
    return response.data;
  },

  removeMember: async (projectId: number, userId: number): Promise<{ message: string }> => {
    const response = await apiClient.delete<{ message: string }>(`/projects/${projectId}/members/${userId}`);
    return response.data;
  },
};
