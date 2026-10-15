import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { PaginatedResult, SystemLogEntry, SystemLogLevel } from '../types';

export interface SystemLogsFilter {
  level?: SystemLogLevel;
  context?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export function useSystemLogs(filter: SystemLogsFilter = {}) {
  return useQuery({
    queryKey: ['system-logs', filter],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResult<SystemLogEntry>>('/system-logs', {
        params: filter,
      });
      return data;
    },
    refetchInterval: 15_000,
  });
}

export function useSystemLogContexts() {
  return useQuery({
    queryKey: ['system-logs', 'contexts'],
    queryFn: async () => {
      const { data } = await apiClient.get<string[]>('/system-logs/contexts');
      return data;
    },
  });
}
