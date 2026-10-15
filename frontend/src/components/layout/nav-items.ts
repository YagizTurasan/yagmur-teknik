import type { ComponentType, SVGProps } from 'react';
import {
  DashboardIcon,
  EmployeesIcon,
  TasksIcon,
  TrackingIcon,
  WhatsappIcon,
  NotificationsIcon,
  SettingsIcon,
  LogsIcon,
} from '../ui/icons';

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Panel', icon: DashboardIcon, end: true },
  { to: '/employees', label: 'Çalışanlar', icon: EmployeesIcon },
  { to: '/tasks', label: 'Görevler', icon: TasksIcon },
  { to: '/assignments', label: 'Takip', icon: TrackingIcon },
  { to: '/whatsapp', label: 'WhatsApp', icon: WhatsappIcon },
  { to: '/notifications', label: 'Bildirimler', icon: NotificationsIcon },
  { to: '/logs', label: 'Loglar', icon: LogsIcon },
  { to: '/settings', label: 'Ayarlar', icon: SettingsIcon },
];
