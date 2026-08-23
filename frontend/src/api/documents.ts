import { apiClient } from './client';
import { DocumentItem, PaginatedResponse } from '../types';

export const documentsApi = {
  list: async (params?: {
    project_id?: number;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<DocumentItem>> => {
    const response = await apiClient.get<PaginatedResponse<DocumentItem>>('/documents/', { params });
    return response.data;
  },

  upload: async (projectId: number, file: File): Promise<{ document: DocumentItem; message: string }> => {
    const formData = new FormData();
    formData.append('project_id', projectId.toString());
    formData.append('file', file);

    const response = await apiClient.post<{ document: DocumentItem; message: string }>(
      '/documents/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  download: async (documentId: number, filename: string): Promise<void> => {
    const response = await apiClient.get(`/documents/${documentId}/download`, {
      responseType: 'blob',
    });
    
    // Create temporary download link in browser
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  delete: async (documentId: number): Promise<{ message: string }> => {
    const response = await apiClient.delete<{ message: string }>(`/documents/${documentId}`);
    return response.data;
  },
};
