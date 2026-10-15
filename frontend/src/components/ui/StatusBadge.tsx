import type { AssignmentStatus } from '../../types';
import { Badge } from './Badge';

const STATUS_CONFIG: Record<AssignmentStatus, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'neutral' }> = {
  pending: { label: 'Bekliyor', variant: 'warning' },
  sent: { label: 'Gönderildi', variant: 'info' },
  delivered: { label: 'İletildi', variant: 'info' },
  completed: { label: 'Tamamlandı', variant: 'success' },
  failed: { label: 'Başarısız', variant: 'error' },
  cancelled: { label: 'İptal', variant: 'neutral' },
};

export function StatusBadge({ status }: { status: AssignmentStatus }) {
  const config = STATUS_CONFIG[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
