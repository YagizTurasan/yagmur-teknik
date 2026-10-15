import { Link } from 'react-router-dom';
import { Card, CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/ErrorState';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';
import { useDashboardSummary } from '../hooks/useDashboard';
import { useWhatsappStatus } from '../hooks/useWhatsapp';
import { useAssignments } from '../hooks/useAssignments';
import { formatRelative } from '../lib/format';

const SUMMARY_CARDS = [
  { key: 'sentToday' as const, label: 'Bugün gönderilen', variant: 'info' },
  { key: 'pending' as const, label: 'Bekleyen', variant: 'warning' },
  { key: 'completedToday' as const, label: 'Bugün tamamlanan', variant: 'success' },
  { key: 'overdue' as const, label: 'Geciken', variant: 'error' },
];

const VARIANT_TEXT: Record<string, string> = {
  info: 'text-info',
  warning: 'text-warning',
  success: 'text-success',
  error: 'text-error',
};

const WHATSAPP_LABEL: Record<string, { text: string; color: string }> = {
  connected: { text: 'Bağlı', color: 'text-success' },
  connecting: { text: 'Bağlanıyor', color: 'text-warning' },
  disconnected: { text: 'Bağlı değil', color: 'text-error' },
};

export function DashboardPage() {
  const summary = useDashboardSummary();
  const whatsapp = useWhatsappStatus();
  const recentActivity = useAssignments({ limit: 6 });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-extrabold text-text">Panel</h1>
        <p className="text-sm text-text-muted">Bugüne genel bakış.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {summary.isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)
          : summary.isError
            ? null
            : SUMMARY_CARDS.map((card) => (
                <Card key={card.key} className="p-4 sm:p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">
                    {card.label}
                  </p>
                  <p className={`mt-1 text-3xl font-extrabold ${VARIANT_TEXT[card.variant]}`}>
                    {summary.data?.[card.key] ?? 0}
                  </p>
                </Card>
              ))}
      </div>
      {summary.isError && <ErrorState onRetry={() => summary.refetch()} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>WhatsApp bağlantısı</CardTitle>
          </CardHeader>
          <CardBody className="flex flex-col gap-3">
            {whatsapp.isLoading ? (
              <Skeleton className="h-10" />
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      whatsapp.data?.state === 'connected'
                        ? 'bg-success'
                        : whatsapp.data?.state === 'connecting'
                          ? 'bg-warning'
                          : 'bg-error'
                    }`}
                  />
                  <span className={`text-sm font-bold ${WHATSAPP_LABEL[whatsapp.data?.state ?? 'disconnected'].color}`}>
                    {WHATSAPP_LABEL[whatsapp.data?.state ?? 'disconnected'].text}
                  </span>
                </div>
                {whatsapp.data?.connectedNumber && (
                  <p className="text-sm text-text-muted">Numara: {whatsapp.data.connectedNumber}</p>
                )}
                {whatsapp.data?.state !== 'connected' && (
                  <Link to="/whatsapp">
                    <Button size="sm" className="w-full">
                      Bağlan
                    </Button>
                  </Link>
                )}
              </>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Son aktivite</CardTitle>
            <Link to="/assignments" className="text-xs font-semibold text-accent-600 hover:underline">
              Tümünü gör
            </Link>
          </CardHeader>
          <CardBody>
            {recentActivity.isLoading ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : recentActivity.data && recentActivity.data.items.length > 0 ? (
              <div className="flex flex-col divide-y divide-border">
                {recentActivity.data.items.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text">
                        {a.task?.title ?? 'Görev'}{' '}
                        <span className="font-normal text-text-muted">— {a.employee?.fullName}</span>
                      </p>
                      <p className="text-xs text-text-subtle">
                        {a.shortCode} · {formatRelative(a.completedAt ?? a.sentAt ?? a.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-text-muted">Henüz bir aktivite yok.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
