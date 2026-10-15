import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { Setting } from '../types';

const KEY = ['settings'];

export function useSettings() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<Setting[]>('/settings');
      return data;
    },
  });
}

export function useUpdateSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: unknown }) => {
      const { data } = await apiClient.put<Setting>(`/settings/${key}`, { value });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export interface SmtpTestResult {
  ok: boolean;
  message: string;
}

export function useTestSmtp() {
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<SmtpTestResult>('/email/test-smtp');
      return data;
    },
  });
}
