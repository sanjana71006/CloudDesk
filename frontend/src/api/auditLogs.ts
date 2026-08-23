import { apiClient } from './client';
import { AuditLog, PaginatedResponse } from '../types';

export const auditLogsApi = {
  list: async (params?: {
    action?: string;
    resource_type?: string;
    user_id?: number;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<AuditLog>> => {
    const response = await apiClient.get<PaginatedResponse<AuditLog>>('/audit-logs/', { params });
    return response.data;
  },
};
