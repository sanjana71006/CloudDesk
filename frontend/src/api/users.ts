import { apiClient } from './client';
import { User, PaginatedResponse, UserRole } from '../types';

export const usersApi = {
  list: async (params?: {
    search?: string;
    role?: UserRole;
    is_active?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<User>> => {
    const response = await apiClient.get<PaginatedResponse<User>>('/users/', { params });
    return response.data;
  },

  listAllMembers: async (): Promise<User[]> => {
    const response = await apiClient.get<User[]>('/users/all-members');
    return response.data;
  },

  create: async (data: { email: string; password: string; full_name: string; role: UserRole }): Promise<User> => {
    const response = await apiClient.post<User>('/users/', data);
    return response.data;
  },

  setStatus: async (userId: number, isActive: boolean): Promise<User> => {
    const response = await apiClient.put<User>(`/users/${userId}/status`, { is_active: isActive });
    return response.data;
  },

  setRole: async (userId: number, role: UserRole): Promise<User> => {
    const response = await apiClient.put<User>(`/users/${userId}/role`, { role });
    return response.data;
  },
};
