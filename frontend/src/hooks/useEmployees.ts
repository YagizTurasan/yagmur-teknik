import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { Employee } from '../types';

const KEY = ['employees'];

export interface EmployeeInput {
  fullName: string;
  phone: string;
  email?: string;
  notes?: string;
}

export function useEmployees(filter: 'all' | 'active' | 'inactive' = 'all') {
  return useQuery({
    queryKey: [...KEY, filter],
    queryFn: async () => {
      const params = filter === 'all' ? {} : { is_active: filter === 'active' };
      const { data } = await apiClient.get<Employee[]>('/employees', { params });
      return data;
    },
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: EmployeeInput) => {
      const { data } = await apiClient.post<Employee>('/employees', input);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: Partial<EmployeeInput> & { isActive?: boolean } }) => {
      const { data } = await apiClient.patch<Employee>(`/employees/${id}`, input);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeactivateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.delete<Employee>(`/employees/${id}`);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
