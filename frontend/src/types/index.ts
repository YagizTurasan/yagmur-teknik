export type UserRole = 'admin' | 'manager';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string | null;
  email: string | null;
  role: UserRole;
}

export interface Employee {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskTriggerType = 'manual' | 'scheduled';
export type NotificationChannel = 'whatsapp' | 'email' | 'panel';

export interface ScheduleSummary {
  cronExpression: string;
  simpleConfig: Record<string, unknown> | null;
  timezone: string;
  isActive: boolean;
  nextRunAt: string | null;
  lastRunAt: string | null;
}

export interface TaskListItem {
  id: string;
  title: string;
  messageBody: string;
  triggerType: TaskTriggerType;
  employeeChannels: NotificationChannel[];
  managerChannels: NotificationChannel[];
  isActive: boolean;
  isAdhoc: boolean;
  overdueAfterMinutes: number;
  createdAt: string;
  updatedAt: string;
  recipientCount: number;
  schedule: ScheduleSummary | null;
}

export interface TaskRecipient {
  id: string;
  taskId: string;
  employeeId: string;
  employee: Employee;
}

export interface RunSummary {
  id: string;
  triggerSource: 'manual' | 'scheduled';
  triggeredByUserId: string | null;
  triggeredAt: string;
  totalAssignments: number;
  completedCount: number;
  pendingCount: number;
  failedCount: number;
}

export interface TaskDetail extends Omit<TaskListItem, 'recipientCount'> {
  recipients: TaskRecipient[];
  recentRuns: RunSummary[];
}

export type AssignmentStatus =
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface Assignment {
  id: string;
  taskRunId: string;
  taskId: string;
  employeeId: string;
  shortCode: string;
  status: AssignmentStatus;
  sentAt: string | null;
  completedAt: string | null;
  confirmationText: string | null;
  failureReason: string | null;
  whatsappMessageId: string | null;
  confirmationToken?: string | null;
  createdAt: string;
  updatedAt: string;
  employee?: Employee;
  task?: TaskListItem;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface DashboardSummary {
  sentToday: number;
  pending: number;
  completedToday: number;
  overdue: number;
}

export type WhatsappState = 'connected' | 'connecting' | 'disconnected';

export interface WhatsappStatus {
  id: string;
  instanceName: string;
  state: WhatsappState;
  connectedNumber: string | null;
  lastCheckedAt: string | null;
  lastConnectedAt: string | null;
  lastDisconnectedAt: string | null;
  reconnectAttempts: number;
  lastError: string | null;
  updatedAt: string;
}

export interface WhatsappQrResponse {
  state: WhatsappState;
  qrcode: { base64?: string; pairingCode?: string | null; code?: string } | null;
}

export type NotificationType =
  | 'task_completed'
  | 'whatsapp_disconnected'
  | 'whatsapp_recovered'
  | 'send_failed';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  relatedTaskId: string | null;
  relatedAssignmentId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface Setting {
  id: string;
  key: string;
  value: unknown;
  updatedAt: string;
}

export interface TaskRunWithAssignments {
  id: string;
  taskId: string;
  triggerSource: 'manual' | 'scheduled';
  triggeredByUserId: string | null;
  triggeredAt: string;
  createdAt: string;
  assignments: Assignment[];
}

export type SystemLogLevel = 'error' | 'warn' | 'info' | 'debug' | 'verbose';

export interface SystemLogEntry {
  id: string;
  level: SystemLogLevel;
  context: string;
  message: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}
