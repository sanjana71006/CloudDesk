import { apiClient } from './client';
import { SystemStats } from '../types';

export const statsApi = {
  getOverview: async (): Promise<SystemStats> => {
    const response = await apiClient.get<SystemStats>('/stats/overview');
    return response.data;
  },
};
