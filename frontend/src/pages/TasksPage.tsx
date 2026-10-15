import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EditIcon, PlusIcon, SendIcon, TasksIcon, TrashIcon } from '../components/ui/icons';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { QuickSendModal } from '../components/tasks/QuickSendModal';
import { useDeactivateTask, useTask, useTasks, useTriggerTask } from '../hooks/useTasks';
import { useToast } from '../components/ui/ToastProvider';
import { extractErrorMessage } from '../lib/api-client';
import { formatDateTime } from '../lib/format';
import type { TaskListItem } from '../types';

export function TasksPage() {
  const navigate = useNavigate();
  const [formTaskId, setFormTaskId] = useState<string | null | undefined>(undefined);
  const [isQuickSendOpen, setIsQuickSendOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<TaskListItem | null>(null);
  const [triggerTarget, setTriggerTarget] = useState<TaskListItem | null>(null);

  const tasks = useTasks();
  const editingTask = useTask(formTaskId ?? undefined);
  const deactivate = useDeactivateTask();
  const trigger = useTriggerTask();
  const { showSuccess, showError } = useToast();

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      await deactivate.mutateAsync(deactivateTarget.id);
      showSuccess(`"${deactivateTarget.title}" pasife alındı.`);
      setDeactivateTarget(null);
    } catch (err) {
      showError(extractErrorMessage(err, 'Görev pasife alınamadı.'));
    }
  };

  const handleTrigger = async () => {
    if (!triggerTarget) return;
    try {
      const result = await trigger.mutateAsync({ id: triggerTarget.id });
      showSuccess(`"${triggerTarget.title}" gönderildi: ${result.assignments.length} alıcı.`);
      setTriggerTarget(null);
    } catch (err) {
      showError(extractErrorMessage(err, 'Görev gönderilemedi.'));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-text">Görevler</h1>
          <p className="text-sm text-text-muted">Manuel ve zamanlanmış görevleri yönetin.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setIsQuickSendOpen(true)}>
            <SendIcon className="h-4 w-4" />
            Hızlı gönder
          </Button>
          <Button onClick={() => setFormTaskId(null)}>
            <PlusIcon className="h-4 w-4" />
            Yeni görev
          </Button>
        </div>
      </div>

      {tasks.isLoading ? (
        <ListSkeleton />
      ) : tasks.isError ? (
        <ErrorState onRetry={() => tasks.refetch()} />
      ) : !tasks.data || tasks.data.length === 0 ? (
        <EmptyState
          icon={<TasksIcon className="h-10 w-10" />}
          title="Henüz görev yok"
          description="İlk görevi oluşturarak başlayın."
          action={
            <Button size="sm" onClick={() => setFormTaskId(null)}>
              İlk görevi oluştur
            </Button>
          }
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wide text-text-subtle">
                <th className="px-5 py-3">Başlık</th>
                <th className="px-5 py-3">Tür</th>
                <th className="px-5 py-3">Alıcı</th>
                <th className="px-5 py-3">Sonraki çalışma</th>
                <th className="px-5 py-3">Durum</th>
                <th className="px-5 py-3 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tasks.data.map((task) => (
                <tr key={task.id} className="hover:bg-surface-hover">
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/tasks/${task.id}`)}
                      className="font-semibold text-text hover:text-accent-600 hover:underline"
                    >
                      {task.title}
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={task.triggerType === 'scheduled' ? 'accent' : 'neutral'}>
                      {task.triggerType === 'scheduled' ? 'Zamanlanmış' : 'Manuel'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-text-muted">{task.recipientCount}</td>
                  <td className="px-5 py-3 text-text-muted">
                    {task.schedule?.nextRunAt ? formatDateTime(task.schedule.nextRunAt) : '—'}
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={task.isActive ? 'success' : 'neutral'}>
                      {task.isActive ? 'Aktif' : 'Pasif'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      {task.isActive && (
                        <button
                          type="button"
                          onClick={() => setTriggerTarget(task)}
                          aria-label="Şimdi gönder"
                          title="Şimdi gönder"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted hover:bg-accent-100 hover:text-accent-700"
                        >
                          <SendIcon className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setFormTaskId(task.id)}
                        aria-label="Düzenle"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted hover:bg-surface-sunken hover:text-text"
                      >
                        <EditIcon className="h-4 w-4" />
                      </button>
                      {task.isActive && (
                        <button
                          type="button"
                          onClick={() => setDeactivateTarget(task)}
                          aria-label="Pasife al"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted hover:bg-error-bg hover:text-error"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <TaskFormModal
        isOpen={formTaskId !== undefined}
        onClose={() => setFormTaskId(undefined)}
        task={formTaskId ? editingTask.data : null}
      />
      <QuickSendModal isOpen={isQuickSendOpen} onClose={() => setIsQuickSendOpen(false)} />

      <ConfirmDialog
        isOpen={Boolean(deactivateTarget)}
        title="Görevi pasife al"
        message={`"${deactivateTarget?.title}" pasife alınacak. Zamanlanmışsa artık otomatik çalışmaz. Devam edilsin mi?`}
        confirmLabel="Pasife al"
        variant="danger"
        isLoading={deactivate.isPending}
        onConfirm={handleDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(triggerTarget)}
        title="Şimdi gönder"
        message={`"${triggerTarget?.title}" görevi kayıtlı alıcılara (${triggerTarget?.recipientCount ?? 0} kişi) hemen gönderilecek. Devam edilsin mi?`}
        confirmLabel="Gönder"
        isLoading={trigger.isPending}
        onConfirm={handleTrigger}
        onCancel={() => setTriggerTarget(null)}
      />
    </div>
  );
}
