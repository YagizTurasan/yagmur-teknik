import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { Assignment, AssignmentStatus, PaginatedResult } from '../types';

export interface AssignmentsFilter {
  status?: AssignmentStatus;
  employee_id?: string;
  task_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export function useAssignments(filter: AssignmentsFilter = {}) {
  return useQuery({
    queryKey: ['assignments', filter],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResult<Assignment>>('/assignments', {
        params: filter,
      });
      return data;
    },
  });
}

export function useAssignmentDetail(shortCode: string | undefined) {
  return useQuery({
    queryKey: ['assignments', 'detail', shortCode],
    queryFn: async () => {
      const { data } = await apiClient.get<Assignment>(`/assignments/${shortCode}`);
      return data;
    },
    enabled: Boolean(shortCode),
  });
}
