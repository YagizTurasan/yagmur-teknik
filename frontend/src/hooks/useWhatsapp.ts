import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { WhatsappQrResponse, WhatsappStatus } from '../types';

const STATUS_KEY = ['whatsapp', 'status'];

export function useWhatsappStatus(options?: { pollMs?: number }) {
  return useQuery({
    queryKey: STATUS_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<WhatsappStatus>('/whatsapp/status');
      return data;
    },
    refetchInterval: options?.pollMs ?? 15_000,
  });
}

export function useWhatsappConnect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<WhatsappQrResponse>('/whatsapp/connect');
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: STATUS_KEY }),
  });
}

export function useWhatsappQr() {
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.get<WhatsappQrResponse>('/whatsapp/qr');
      return data;
    },
  });
}

export function useWhatsappDisconnect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<WhatsappStatus>('/whatsapp/disconnect');
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: STATUS_KEY }),
  });
}

export function useWhatsappReconnect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<WhatsappQrResponse>('/whatsapp/reconnect');
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: STATUS_KEY }),
  });
}
