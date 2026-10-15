import { useState } from 'react';
import { Card } from '../components/ui/Card';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { TrackingIcon } from '../components/ui/icons';
import { AssignmentDetailModal } from '../components/assignments/AssignmentDetailModal';
import { useAssignments, type AssignmentsFilter } from '../hooks/useAssignments';
import { useEmployees } from '../hooks/useEmployees';
import { useTasks } from '../hooks/useTasks';
import { formatDateTime } from '../lib/format';
import type { AssignmentStatus } from '../types';

const STATUS_OPTIONS: { value: AssignmentStatus; label: string }[] = [
  { value: 'pending', label: 'Bekliyor' },
  { value: 'sent', label: 'Gönderildi' },
  { value: 'delivered', label: 'İletildi' },
  { value: 'completed', label: 'Tamamlandı' },
  { value: 'failed', label: 'Başarısız' },
  { value: 'cancelled', label: 'İptal' },
];

export function AssignmentsPage() {
  const [filter, setFilter] = useState<AssignmentsFilter>({ page: 1, limit: 20 });
  const [selectedShortCode, setSelectedShortCode] = useState<string | null>(null);

  const employees = useEmployees('all');
  const tasks = useTasks();
  const assignments = useAssignments(filter);

  const updateFilter = (patch: Partial<AssignmentsFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch, page: 1 }));
  };

  const totalPages = assignments.data ? Math.max(1, Math.ceil(assignments.data.total / (filter.limit ?? 20))) : 1;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold text-text">Takip</h1>
        <p className="text-sm text-text-muted">Gönderim durumlarını izleyin.</p>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            label="Durum"
            value={filter.status ?? ''}
            onChange={(e) => updateFilter({ status: (e.target.value || undefined) as AssignmentStatus | undefined })}
          >
            <option value="">Hepsi</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <Select
            label="Çalışan"
            value={filter.employee_id ?? ''}
            onChange={(e) => updateFilter({ employee_id: e.target.value || undefined })}
          >
            <option value="">Hepsi</option>
            {employees.data?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.fullName}
              </option>
            ))}
          </Select>
          <Select
            label="Görev"
            value={filter.task_id ?? ''}
            onChange={(e) => updateFilter({ task_id: e.target.value || undefined })}
          >
            <option value="">Hepsi</option>
            {tasks.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>
          <Input
            label="Başlangıç"
            type="date"
            value={filter.date_from?.slice(0, 10) ?? ''}
            onChange={(e) => updateFilter({ date_from: e.target.value || undefined })}
          />
          <Input
            label="Bitiş"
            type="date"
            value={filter.date_to?.slice(0, 10) ?? ''}
            onChange={(e) => updateFilter({ date_to: e.target.value || undefined })}
          />
        </div>
      </Card>

      {assignments.isLoading ? (
        <ListSkeleton />
      ) : assignments.isError ? (
        <ErrorState onRetry={() => assignments.refetch()} />
      ) : !assignments.data || assignments.data.items.length === 0 ? (
        <EmptyState icon={<TrackingIcon className="h-10 w-10" />} title="Kayıt bulunamadı" />
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wide text-text-subtle">
                  <th className="px-5 py-3">Kod</th>
                  <th className="px-5 py-3">Görev</th>
                  <th className="px-5 py-3">Çalışan</th>
                  <th className="px-5 py-3">Durum</th>
                  <th className="px-5 py-3">Gönderildi</th>
                  <th className="px-5 py-3">Tamamlandı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assignments.data.items.map((a) => (
                  <tr
                    key={a.id}
                    className="cursor-pointer hover:bg-surface-hover"
                    onClick={() => setSelectedShortCode(a.shortCode)}
                  >
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-accent-700">{a.shortCode}</td>
                    <td className="px-5 py-3 text-text">{a.task?.title}</td>
                    <td className="px-5 py-3 text-text-muted">{a.employee?.fullName}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-5 py-3 text-text-muted">{formatDateTime(a.sentAt)}</td>
                    <td className="px-5 py-3 text-text-muted">{formatDateTime(a.completedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="flex items-center justify-between">
            <span className="text-sm text-text-muted">
              Toplam {assignments.data.total} kayıt · Sayfa {filter.page ?? 1}/{totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={(filter.page ?? 1) <= 1}
                onClick={() => setFilter((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
              >
                Önceki
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={(filter.page ?? 1) >= totalPages}
                onClick={() => setFilter((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
              >
                Sonraki
              </Button>
            </div>
          </div>
        </>
      )}

      <AssignmentDetailModal shortCode={selectedShortCode} onClose={() => setSelectedShortCode(null)} />
    </div>
  );
}
