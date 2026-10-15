import { useState } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { Badge } from '../components/ui/Badge';
import { NotificationsIcon } from '../components/ui/icons';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '../hooks/useNotifications';
import { formatDateTime } from '../lib/format';
import type { NotificationType } from '../types';

const TYPE_CONFIG: Record<NotificationType, { label: string; variant: 'success' | 'error' | 'warning' | 'info' }> = {
  task_completed: { label: 'Görev tamamlandı', variant: 'success' },
  whatsapp_disconnected: { label: 'WhatsApp bağlantısı kesildi', variant: 'error' },
  whatsapp_recovered: { label: 'WhatsApp yeniden bağlandı', variant: 'success' },
  send_failed: { label: 'Gönderim başarısız', variant: 'warning' },
};

export function NotificationsPage() {
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [page, setPage] = useState(1);

  const notifications = useNotifications({
    is_read: readFilter === 'all' ? undefined : readFilter === 'read',
    page,
    limit: 20,
  });
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const totalPages = notifications.data ? Math.max(1, Math.ceil(notifications.data.total / 20)) : 1;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-text">Bildirimler</h1>
          <p className="text-sm text-text-muted">Sistem içi bildirimlerin tamamı.</p>
        </div>
        <Button variant="secondary" onClick={() => markAllRead.mutate()} isLoading={markAllRead.isPending}>
          Tümünü okundu işaretle
        </Button>
      </div>

      <Select
        label="Filtre"
        value={readFilter}
        onChange={(e) => {
          setReadFilter(e.target.value as typeof readFilter);
          setPage(1);
        }}
        className="max-w-xs"
      >
        <option value="all">Hepsi</option>
        <option value="unread">Okunmamış</option>
        <option value="read">Okunmuş</option>
      </Select>

      {notifications.isLoading ? (
        <ListSkeleton />
      ) : notifications.isError ? (
        <ErrorState onRetry={() => notifications.refetch()} />
      ) : !notifications.data || notifications.data.items.length === 0 ? (
        <EmptyState icon={<NotificationsIcon className="h-10 w-10" />} title="Bildirim yok" />
      ) : (
        <>
          <Card className="divide-y divide-border">
            {notifications.data.items.map((n) => {
              const typeConfig = TYPE_CONFIG[n.type];
              return (
                <div key={n.id} className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.isRead && <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />}
                      <span className="text-sm font-semibold text-text">{n.title}</span>
                      <Badge variant={typeConfig.variant}>{typeConfig.label}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-text-muted">{n.body}</p>
                    <p className="mt-1 text-xs text-text-subtle">{formatDateTime(n.createdAt)}</p>
                  </div>
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markRead.mutate(n.id)}
                      isLoading={markRead.isPending && markRead.variables === n.id}
                    >
                      Okundu işaretle
                    </Button>
                  )}
                </div>
              );
            })}
          </Card>

          <div className="flex items-center justify-between">
            <span className="text-sm text-text-muted">
              Toplam {notifications.data.total} bildirim · Sayfa {page}/{totalPages}
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Önceki
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Sonraki
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
