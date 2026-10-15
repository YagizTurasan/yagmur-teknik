import { useMutation } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';

export interface ChangePasswordInput {
  current_password: string;
  new_password: string;
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: ChangePasswordInput) => {
      await apiClient.post('/auth/change-password', input);
    },
  });
}
