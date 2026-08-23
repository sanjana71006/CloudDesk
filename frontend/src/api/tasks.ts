import { apiClient } from './client';
import { Task, TaskStats, PaginatedResponse, TaskStatus, TaskPriority } from '../types';

export const tasksApi = {
  list: async (params?: {
    project_id?: number;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignee_id?: number;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Task>> => {
    const response = await apiClient.get<PaginatedResponse<Task>>('/tasks/', { params });
    return response.data;
  },

  getStats: async (projectId?: number): Promise<TaskStats> => {
    const response = await apiClient.get<TaskStats>('/tasks/stats/summary', {
      params: projectId ? { project_id: projectId } : {},
    });
    return response.data;
  },

  getById: async (id: number): Promise<Task> => {
    const response = await apiClient.get<Task>(`/tasks/${id}`);
    return response.data;
  },

  create: async (data: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    due_date?: string | null;
    project_id: number;
    assignee_id?: number | null;
  }): Promise<Task> => {
    const response = await apiClient.post<Task>('/tasks/', data);
    return response.data;
  },

  update: async (
    id: number,
    data: {
      title?: string;
      description?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      due_date?: string | null;
      assignee_id?: number | null;
    }
  ): Promise<Task> => {
    const response = await apiClient.put<Task>(`/tasks/${id}`, data);
    return response.data;
  },

  updateStatus: async (id: number, status: TaskStatus): Promise<Task> => {
    const response = await apiClient.patch<Task>(`/tasks/${id}/status`, { status });
    return response.data;
  },

  delete: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.delete<{ message: string }>(`/tasks/${id}`);
    return response.data;
  },
};
