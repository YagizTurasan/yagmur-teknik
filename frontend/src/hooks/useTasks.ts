import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type {
  NotificationChannel,
  RunSummary,
  TaskDetail,
  TaskListItem,
  TaskRunWithAssignments,
  TaskTriggerType,
} from '../types';

const LIST_KEY = ['tasks'];
const detailKey = (id: string) => ['tasks', id];
const runsKey = (id: string) => ['tasks', id, 'runs'];

export interface SimpleScheduleConfigInput {
  mode: 'daily' | 'weekly' | 'monthly';
  hour: number;
  minute: number;
  weekday?: number;
  day?: number;
}

export interface ScheduleInput {
  cron_expression?: string;
  simple_config?: SimpleScheduleConfigInput;
  timezone?: string;
}

export interface TaskInput {
  title: string;
  message_body: string;
  trigger_type: TaskTriggerType;
  employee_channels: NotificationChannel[];
  manager_channels: NotificationChannel[];
  recipient_employee_ids: string[];
  schedule?: ScheduleInput;
  overdue_after_minutes?: number;
}

export interface QuickSendInput {
  title: string;
  message_body: string;
  employee_channels: NotificationChannel[];
  manager_channels: NotificationChannel[];
  recipient_employee_ids: string[];
}

export function useTasks(filter?: { trigger_type?: TaskTriggerType; is_active?: boolean }) {
  return useQuery({
    queryKey: [...LIST_KEY, filter],
    queryFn: async () => {
      const { data } = await apiClient.get<TaskListItem[]>('/tasks', { params: filter });
      return data;
    },
  });
}

export function useTask(id: string | undefined) {
  return useQuery({
    queryKey: detailKey(id ?? ''),
    queryFn: async () => {
      const { data } = await apiClient.get<TaskDetail>(`/tasks/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useTaskRuns(id: string | undefined) {
  return useQuery({
    queryKey: runsKey(id ?? ''),
    queryFn: async () => {
      const { data } = await apiClient.get<RunSummary[]>(`/tasks/${id}/runs`);
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: TaskInput) => {
      const { data } = await apiClient.post<TaskDetail>('/tasks', input);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: LIST_KEY }),
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: Partial<TaskInput> & { is_active?: boolean } }) => {
      const { data } = await apiClient.patch<TaskDetail>(`/tasks/${id}`, input);
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: LIST_KEY });
      queryClient.invalidateQueries({ queryKey: detailKey(variables.id) });
    },
  });
}

export function useDeactivateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.delete<TaskDetail>(`/tasks/${id}`);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: LIST_KEY }),
  });
}

export function useTriggerTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, overrideEmployeeIds }: { id: string; overrideEmployeeIds?: string[] }) => {
      const { data } = await apiClient.post<TaskRunWithAssignments>(`/tasks/${id}/trigger`, {
        override_employee_ids: overrideEmployeeIds,
      });
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: detailKey(variables.id) });
      queryClient.invalidateQueries({ queryKey: runsKey(variables.id) });
      queryClient.invalidateQueries({ queryKey: ['assignments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
    },
  });
}

export function useQuickSend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: QuickSendInput) => {
      const { data } = await apiClient.post<TaskRunWithAssignments>('/tasks/quick-send', input);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LIST_KEY });
      queryClient.invalidateQueries({ queryKey: ['assignments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
    },
  });
}
