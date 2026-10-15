import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Card, CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/ErrorState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EditIcon, SendIcon } from '../components/ui/icons';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { useTask, useTaskRuns, useTriggerTask } from '../hooks/useTasks';
import { useToast } from '../components/ui/ToastProvider';
import { extractErrorMessage } from '../lib/api-client';
import { formatDateTime } from '../lib/format';

const CHANNEL_LABELS: Record<string, string> = { whatsapp: 'WhatsApp', email: 'E-posta', panel: 'Panel' };

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isTriggerOpen, setIsTriggerOpen] = useState(false);

  const task = useTask(id);
  const runs = useTaskRuns(id);
  const trigger = useTriggerTask();
  const { showSuccess, showError } = useToast();

  const handleTrigger = async () => {
    if (!id) return;
    try {
      const result = await trigger.mutateAsync({ id });
      showSuccess(`Gönderildi: ${result.assignments.length} alıcı.`);
      setIsTriggerOpen(false);
    } catch (err) {
      showError(extractErrorMessage(err, 'Görev gönderilemedi.'));
    }
  };

  if (task.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  if (task.isError || !task.data) {
    return <ErrorState onRetry={() => task.refetch()} message="Görev yüklenemedi." />;
  }

  const t = task.data;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Link to="/tasks" className="text-xs font-semibold text-accent-600 hover:underline">
            ← Görevler
          </Link>
          <h1 className="mt-1 text-xl font-extrabold text-text">{t.title}</h1>
          <div className="mt-1 flex items-center gap-2">
            <Badge variant={t.triggerType === 'scheduled' ? 'accent' : 'neutral'}>
              {t.triggerType === 'scheduled' ? 'Zamanlanmış' : 'Manuel'}
            </Badge>
            <Badge variant={t.isActive ? 'success' : 'neutral'}>{t.isActive ? 'Aktif' : 'Pasif'}</Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setIsFormOpen(true)}>
            <EditIcon className="h-4 w-4" />
            Düzenle
          </Button>
          {t.isActive && (
            <Button onClick={() => setIsTriggerOpen(true)}>
              <SendIcon className="h-4 w-4" />
              Şimdi gönder
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Mesaj</CardTitle>
          </CardHeader>
          <CardBody className="flex flex-col gap-4">
            <p className="whitespace-pre-wrap text-sm text-text">{t.messageBody}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">
                  Çalışana bildirim
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {t.employeeChannels.map((c) => (
                    <Badge key={c} variant="info">
                      {CHANNEL_LABELS[c] ?? c}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">
                  Yöneticiye bildirim
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {t.managerChannels.map((c) => (
                    <Badge key={c} variant="info">
                      {CHANNEL_LABELS[c] ?? c}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            {t.schedule && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">Zamanlama</p>
                <p className="mt-1 text-sm text-text">
                  <code className="rounded bg-surface-sunken px-1.5 py-0.5 text-xs">
                    {t.schedule.cronExpression}
                  </code>{' '}
                  · {t.schedule.timezone}
                </p>
                <p className="mt-1 text-sm text-text-muted">
                  Sonraki çalışma: {t.schedule.nextRunAt ? formatDateTime(t.schedule.nextRunAt) : '—'}
                  {' · '}Son çalışma: {t.schedule.lastRunAt ? formatDateTime(t.schedule.lastRunAt) : '—'}
                </p>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alıcılar ({t.recipients.length})</CardTitle>
          </CardHeader>
          <CardBody>
            <ul className="flex flex-col divide-y divide-border">
              {t.recipients.map((r) => (
                <li key={r.id} className="py-2 text-sm">
                  <p className="font-medium text-text">{r.employee.fullName}</p>
                  <p className="text-xs text-text-subtle">{r.employee.phone}</p>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Gönderim geçmişi</CardTitle>
        </CardHeader>
        <CardBody>
          {runs.isLoading ? (
            <Skeleton className="h-24" />
          ) : !runs.data || runs.data.length === 0 ? (
            <p className="py-4 text-center text-sm text-text-muted">Henüz gönderim yapılmadı.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wide text-text-subtle">
                    <th className="py-2 pr-4">Zaman</th>
                    <th className="py-2 pr-4">Kaynak</th>
                    <th className="py-2 pr-4">Toplam</th>
                    <th className="py-2 pr-4">Tamamlanan</th>
                    <th className="py-2 pr-4">Bekleyen</th>
                    <th className="py-2 pr-4">Başarısız</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {runs.data.map((run) => (
                    <tr key={run.id}>
                      <td className="py-2 pr-4 text-text">{formatDateTime(run.triggeredAt)}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={run.triggerSource === 'scheduled' ? 'accent' : 'neutral'}>
                          {run.triggerSource === 'scheduled' ? 'Zamanlanmış' : 'Manuel'}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 text-text-muted">{run.totalAssignments}</td>
                      <td className="py-2 pr-4">
                        <StatusBadge status="completed" /> {run.completedCount}
                      </td>
                      <td className="py-2 pr-4">
                        <StatusBadge status="pending" /> {run.pendingCount}
                      </td>
                      <td className="py-2 pr-4">
                        <StatusBadge status="failed" /> {run.failedCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <TaskFormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} task={t} />

      <ConfirmDialog
        isOpen={isTriggerOpen}
        title="Şimdi gönder"
        message={`"${t.title}" görevi kayıtlı alıcılara (${t.recipients.length} kişi) hemen gönderilecek. Devam edilsin mi?`}
        confirmLabel="Gönder"
        isLoading={trigger.isPending}
        onConfirm={handleTrigger}
        onCancel={() => setIsTriggerOpen(false)}
      />
    </div>
  );
}
